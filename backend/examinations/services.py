from collections import defaultdict
from datetime import timedelta
from decimal import Decimal
import random
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from assignments.models import Assignment
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from grading.sandbox import SandboxExecutionClient
from question_bank.models import Question
from submissions.models import AssignmentAttempt
from .models import Examination, ExaminationAttempt, ExaminationResult


def _norm(val: str) -> str:
    return " ".join((val or "").strip().lower().split())


class ExaminationService:
    @staticmethod
    def check_eligibility(student, examination: Examination) -> tuple[bool, list[str]]:
        reasons: list[str] = []
        if examination.publication_status != "published":
            reasons.append("Examination is not currently published.")

        enrollment = Enrollment.objects.filter(
            student=student,
            course=examination.course,
            status__in=("approved", "active", "completed"),
        ).first()
        if not enrollment:
            reasons.append("Active enrollment in this course is required.")
            return False, reasons

        if enrollment.progress_percentage < examination.min_lesson_completion_percentage:
            reasons.append(
                f"Course progress ({enrollment.progress_percentage}%) is below required "
                f"{examination.min_lesson_completion_percentage}%."
            )

        if examination.require_published_assignments_passed:
            pub_assignments = Assignment.objects.filter(
                course=examination.course,
                publication_status="published",
            )
            for asg in pub_assignments:
                passed = AssignmentAttempt.objects.filter(
                    student=student,
                    assignment=asg,
                    passed=True,
                ).exists()
                if not passed:
                    reasons.append(f"Pass required assignment: {asg.title}.")

        completed_cnt = ExaminationAttempt.objects.filter(
            student=student,
            examination=examination,
        ).exclude(status="in_progress").count()
        if completed_cnt >= examination.attempt_limit:
            reasons.append(f"Attempt limit ({examination.attempt_limit}) reached.")

        return len(reasons) == 0, reasons

    @staticmethod
    def select_randomized_questions(examination: Examination) -> list[Question]:
        pool = list(
            Question.objects.filter(
                course=examination.course,
                approval_status="approved",
            ).prefetch_related("options", "test_cases")
        )
        if not pool:
            raise ValidationError(
                {"detail": "No approved questions exist in the bank for this course."}
            )

        chosen_ids: set = set()
        chosen: list[Question] = []
        distribution = examination.question_type_distribution or {}

        for qtype, count in distribution.items():
            target = max(0, int(count))
            if target == 0:
                continue
            candidates = [q for q in pool if q.question_type == qtype and q.id not in chosen_ids]
            pick = random.sample(candidates, min(target, len(candidates)))
            for q in pick:
                chosen_ids.add(q.id)
                chosen.append(q)

        remaining_needed = max(0, examination.total_questions - len(chosen))
        if remaining_needed > 0:
            leftover = [q for q in pool if q.id not in chosen_ids]
            extra = random.sample(leftover, min(remaining_needed, len(leftover)))
            chosen.extend(extra)

        random.shuffle(chosen)
        return chosen

    @staticmethod
    @transaction.atomic
    def start_exam_attempt(
        student, examination: Examination, request=None
    ) -> ExaminationAttempt:
        now = timezone.now()
        existing = (
            ExaminationAttempt.objects.select_for_update()
            .filter(student=student, examination=examination, status="in_progress")
            .order_by("-attempt_number")
            .first()
        )
        if existing:
            if now <= existing.expires_at:
                return existing
            ExaminationService.submit_and_evaluate(
                existing, student=student, auto=True, request=request
            )

        eligible, reasons = ExaminationService.check_eligibility(student, examination)
        if not eligible:
            raise PermissionDenied(" ".join(reasons))

        questions = ExaminationService.select_randomized_questions(examination)
        total_attempts = ExaminationAttempt.objects.filter(
            student=student, examination=examination
        ).count()
        expires_at = now + timedelta(minutes=max(1, examination.duration_minutes))

        attempt = ExaminationAttempt.objects.create(
            student=student,
            examination=examination,
            attempt_number=total_attempts + 1,
            started_at=now,
            expires_at=expires_at,
            status="in_progress",
            selected_question_ids=[str(q.id) for q in questions],
        )
        AuditService.log(
            action="EXAM_ATTEMPT_STARTED",
            actor=student,
            target_type="ExaminationAttempt",
            target_id=str(attempt.id),
            request=request,
        )
        return attempt

    @staticmethod
    def save_exam_answer(
        attempt: ExaminationAttempt,
        student,
        question_id,
        selected_option_id=None,
        answer_text: str = "",
        code_submission: str = "",
        request=None,
    ) -> ExaminationAttempt:
        if attempt.student_id != student.id:
            raise PermissionDenied("Cannot modify another student's examination attempt.")

        fresh = ExaminationAttempt.objects.get(pk=attempt.pk)
        if fresh.status != "in_progress":
            raise ValidationError({"detail": "Examination attempt is already submitted."})

        if timezone.now() > fresh.expires_at:
            ExaminationService.submit_and_evaluate(
                fresh, student=student, auto=True, request=request
            )
            raise ValidationError(
                {
                    "detail": "Examination time expired — previously saved answers were submitted.",
                    "auto_submitted": True,
                }
            )

        q_str = str(question_id)
        if q_str not in [str(x) for x in (fresh.selected_question_ids or [])]:
            raise ValidationError({"question": "Question does not belong to this examination attempt."})

        with transaction.atomic():
            locked = ExaminationAttempt.objects.select_for_update().get(pk=attempt.pk)
            answers = dict(locked.saved_answers or {})
            answers[q_str] = {
                "selected_option_id": str(selected_option_id) if selected_option_id else None,
                "answer_text": answer_text,
                "code_submission": code_submission,
                "saved_at": timezone.now().isoformat(),
            }
            locked.saved_answers = answers
            locked.save(update_fields=["saved_answers", "updated_at"])
            return locked

    @staticmethod
    @transaction.atomic
    def submit_and_evaluate(
        attempt: ExaminationAttempt,
        student=None,
        auto: bool = False,
        request=None,
    ) -> ExaminationResult:
        locked = ExaminationAttempt.objects.select_for_update().get(pk=attempt.pk)
        if student and locked.student_id != student.id:
            raise PermissionDenied("Cannot submit another student's examination attempt.")

        existing_res = ExaminationResult.objects.filter(attempt=locked).first()
        if locked.status != "in_progress" and existing_res:
            return existing_res

        now = timezone.now()
        expired = auto or (now > locked.expires_at)
        locked.is_auto_submitted = expired
        locked.submitted_at = min(now, locked.expires_at) if expired else now

        q_ids = locked.selected_question_ids or []
        q_map = {
            str(q.id): q
            for q in Question.objects.filter(id__in=q_ids).prefetch_related("options", "test_cases")
        }
        saved = locked.saved_answers or {}

        correct_count = 0
        incorrect_count = 0
        unanswered_count = 0
        marks_obtained = Decimal("0.00")
        total_marks = 0
        topic_stats = defaultdict(
            lambda: {
                "correct": 0,
                "total": 0,
                "marks_obtained": Decimal("0.00"),
                "total_marks": 0,
            }
        )
        explanations = []
        requires_manual = False

        for qid in q_ids:
            q = q_map.get(str(qid))
            if not q:
                continue
            max_m = q.marks or locked.examination.marks_per_question
            total_marks += max_m
            t_name = q.topic_label or (q.topic.title if q.topic else locked.examination.course.title)
            topic_stats[t_name]["total"] += 1
            topic_stats[t_name]["total_marks"] += max_m

            ans = saved.get(str(qid), {})
            sel_opt_id = ans.get("selected_option_id")
            ans_text = ans.get("answer_text") or ""
            code_sub = ans.get("code_submission") or ""

            selected_opt = q.options.filter(pk=sel_opt_id).first() if sel_opt_id else None
            expected_label = q.expected_answer
            if q.question_type in ("multiple_choice", "true_false"):
                c_opt = q.options.filter(is_correct=True).first()
                if c_opt:
                    expected_label = c_opt.label
                student_disp = selected_opt.label if selected_opt else ans_text
            elif q.question_type in ("practical_programming", "debugging"):
                student_disp = code_sub
            else:
                student_disp = ans_text

            if not sel_opt_id and not ans_text.strip() and not code_sub.strip():
                unanswered_count += 1
                explanations.append(
                    {
                        "question_id": str(q.id),
                        "question_text": q.question_text,
                        "question_type": q.question_type,
                        "topic": t_name,
                        "student_answer": "",
                        "expected_answer": expected_label,
                        "marks_awarded": 0.0,
                        "marks_available": max_m,
                        "is_correct": False,
                        "explanation": q.explanation,
                    }
                )
                continue

            awarded = Decimal("0.00")
            is_right = False
            exec_status = ""
            tc_passed = 0
            tc_failed = 0

            if q.question_type in ("multiple_choice", "true_false"):
                is_right = bool(selected_opt and selected_opt.is_correct) or (
                    bool(q.expected_answer) and _norm(ans_text) == _norm(q.expected_answer)
                )
                awarded = Decimal(max_m if is_right else 0)
            elif q.question_type in ("fill_in_gap", "code_output"):
                accepted = [_norm(x) for x in (q.accepted_answers or []) if str(x).strip()]
                if q.expected_answer:
                    accepted.append(_norm(q.expected_answer))
                is_right = _norm(ans_text) in accepted
                awarded = Decimal(max_m if is_right else 0)
            elif q.question_type in ("practical_programming", "debugging"):
                tcs = [
                    {
                        "name": tc.name,
                        "input_data": tc.input_data,
                        "expected_output": tc.expected_output,
                        "marks_weight": tc.marks_weight,
                    }
                    for tc in q.test_cases.all()
                ]
                res = SandboxExecutionClient.execute(
                    language=q.language or locked.examination.course.default_language or "python",
                    source_code=code_sub,
                    test_cases=tcs,
                )
                exec_status = res["execution_status"]
                if res["available"]:
                    results = res.get("results") or []
                    tw = sum(int(r.get("marks_weight", 1)) for r in results) or 1
                    pw = sum(int(r.get("marks_weight", 1)) for r in results if r.get("passed"))
                    tc_passed = sum(1 for r in results if r.get("passed"))
                    tc_failed = len(results) - tc_passed
                    awarded = (Decimal(max_m) * Decimal(pw) / Decimal(tw)).quantize(Decimal("0.01"))
                    is_right = len(results) > 0 and tc_failed == 0
                else:
                    requires_manual = True
            else:
                requires_manual = True

            if is_right:
                correct_count += 1
                topic_stats[t_name]["correct"] += 1
            else:
                incorrect_count += 1

            marks_obtained += awarded
            topic_stats[t_name]["marks_obtained"] += awarded
            explanations.append(
                {
                    "question_id": str(q.id),
                    "question_text": q.question_text,
                    "question_type": q.question_type,
                    "topic": t_name,
                    "student_answer": student_disp,
                    "expected_answer": expected_label,
                    "marks_awarded": float(awarded),
                    "marks_available": max_m,
                    "is_correct": is_right,
                    "explanation": q.explanation,
                    "execution_status": exec_status,
                    "test_cases_passed": tc_passed,
                    "test_cases_failed": tc_failed,
                }
            )

        effective_total = total_marks or 100
        pct = ((marks_obtained * Decimal("100")) / Decimal(effective_total)).quantize(Decimal("0.01"))
        passed_flag = float(pct) >= float(locked.examination.pass_mark_percentage)

        topic_perf = []
        recommendations = []
        for t_name, data in topic_stats.items():
            t_total_m = data["total_marks"] or 1
            t_pct = round(float(data["marks_obtained"] * Decimal("100") / Decimal(t_total_m)), 2)
            topic_perf.append(
                {
                    "topic": t_name,
                    "correct": data["correct"],
                    "total": data["total"],
                    "marks_obtained": float(data["marks_obtained"]),
                    "total_marks": data["total_marks"],
                    "percentage": t_pct,
                }
            )
            if t_pct < 70.0:
                recommendations.append(f"Revise '{t_name}' (scored {t_pct}%).")

        locked.status = "auto_submitted" if expired else "graded"
        locked.save(update_fields=["is_auto_submitted", "submitted_at", "status", "updated_at"])

        result = ExaminationResult.objects.create(
            attempt=locked,
            student=locked.student,
            examination=locked.examination,
            total_questions=len(q_ids),
            correct_answers=correct_count,
            incorrect_answers=incorrect_count,
            unanswered_questions=unanswered_count,
            marks_obtained=marks_obtained,
            total_marks=effective_total,
            percentage=pct,
            passed=passed_flag,
            topic_performance=topic_perf,
            question_explanations=explanations,
            revision_recommendations=recommendations,
            review_released=(not requires_manual),
        )
        AuditService.log(
            action="EXAM_SUBMITTED",
            actor=locked.student,
            target_type="ExaminationResult",
            target_id=str(result.id),
            request=request,
            metadata={"percentage": str(pct), "passed": passed_flag},
        )
        return result

    @staticmethod
    def sweep_expired_exam_attempts() -> int:
        now = timezone.now()
        count = 0
        for att in ExaminationAttempt.objects.filter(
            status="in_progress", expires_at__lte=now
        ):
            ExaminationService.submit_and_evaluate(att, auto=True)
            count += 1
        return count
