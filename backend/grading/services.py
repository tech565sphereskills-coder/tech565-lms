from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from question_bank.models import Question, QuestionOption
from submissions.models import AssignmentAttempt, Submission
from .models import Grade, QuestionGradeDetail
from .sandbox import SandboxExecutionClient


def _normalize_text(val: str) -> str:
    return " ".join((val or "").strip().lower().split())


class GradingService:
    @staticmethod
    @transaction.atomic
    def grade_attempt(
        attempt: AssignmentAttempt,
        actor=None,
        release_if_objective: bool = True,
        request=None,
    ) -> Grade:
        if attempt.status == "in_progress":
            raise ValidationError({"detail": "Cannot grade an attempt that is still in progress."})

        submission = Submission.objects.filter(attempt=attempt).first()
        if not submission:
            raise ValidationError({"detail": "Submission record is missing for this attempt."})

        links_by_qid = {
            str(link.question_id): link
            for link in attempt.assignment.question_links.select_related("question")
        }
        q_ids = attempt.selected_question_ids or list(links_by_qid.keys())
        questions = {
            str(q.id): q
            for q in Question.objects.filter(id__in=q_ids).prefetch_related("options", "test_cases")
        }
        answers_by_qid = {
            str(ans.question_id): ans for ans in attempt.answers.all()
        }

        grade, _ = Grade.objects.get_or_create(
            attempt=attempt,
            defaults={
                "submission": submission,
                "total_marks": attempt.total_marks or attempt.assignment.total_marks,
            },
        )
        grade.question_details.all().delete()

        total_available = 0
        total_awarded = Decimal("0.00")
        correct_count = 0
        incorrect_count = 0
        unanswered_count = 0
        requires_manual = False

        for qid in q_ids:
            q = questions.get(str(qid))
            if not q:
                continue
            link = links_by_qid.get(str(qid))
            max_marks = (link.marks_override if link and link.marks_override else q.marks)
            total_available += max_marks
            ans = answers_by_qid.get(str(qid))
            topic_name = q.topic_label or (q.topic.title if q.topic else attempt.assignment.topic_label)

            # Determine submitted display text
            selected_opt = None
            if ans and ans.selected_option_id:
                selected_opt = q.options.filter(pk=ans.selected_option_id).first()

            if q.question_type in ("multiple_choice", "true_false"):
                ans_display = selected_opt.label if selected_opt else (ans.answer_text if ans else "")
            elif q.question_type in ("practical_programming", "debugging"):
                ans_display = ans.code_submission if ans else ""
            else:
                ans_display = ans.answer_text if ans else ""

            if not ans or (
                not selected_opt
                and not (ans.answer_text or "").strip()
                and not (ans.code_submission or "").strip()
            ):
                unanswered_count += 1
                QuestionGradeDetail.objects.create(
                    grade=grade,
                    question=q,
                    student_answer_display="",
                    marks_available=max_marks,
                    marks_awarded=Decimal("0"),
                    is_correct=False,
                    grading_method="unanswered",
                    feedback="No answer submitted.",
                    topic_tested=topic_name,
                    suggested_revision_area=topic_name,
                )
                continue

            if q.question_type in ("multiple_choice", "true_false"):
                is_right = False
                if selected_opt:
                    is_right = bool(selected_opt.is_correct)
                elif q.expected_answer:
                    is_right = _normalize_text(ans.answer_text) == _normalize_text(q.expected_answer)
                awarded = Decimal(max_marks if is_right else 0)
                if is_right:
                    correct_count += 1
                else:
                    incorrect_count += 1
                total_awarded += awarded
                QuestionGradeDetail.objects.create(
                    grade=grade,
                    question=q,
                    student_answer_display=ans_display,
                    marks_available=max_marks,
                    marks_awarded=awarded,
                    is_correct=is_right,
                    grading_method="exact_match",
                    feedback="Correct." if is_right else (q.explanation or "Incorrect option selected."),
                    topic_tested=topic_name,
                    suggested_revision_area="" if is_right else topic_name,
                )

            elif q.question_type in ("fill_in_gap", "code_output"):
                accepted = [_normalize_text(x) for x in (q.accepted_answers or []) if str(x).strip()]
                if q.expected_answer:
                    accepted.append(_normalize_text(q.expected_answer))
                is_right = _normalize_text(ans.answer_text) in accepted
                awarded = Decimal(max_marks if is_right else 0)
                if is_right:
                    correct_count += 1
                else:
                    incorrect_count += 1
                total_awarded += awarded
                QuestionGradeDetail.objects.create(
                    grade=grade,
                    question=q,
                    student_answer_display=ans_display,
                    marks_available=max_marks,
                    marks_awarded=awarded,
                    is_correct=is_right,
                    grading_method="fill_gap",
                    feedback="Exact match." if is_right else (q.explanation or "Output/answer did not match expected value."),
                    topic_tested=topic_name,
                    suggested_revision_area="" if is_right else topic_name,
                )

            elif q.question_type in ("practical_programming", "debugging"):
                tc_list = [
                    {
                        "name": tc.name,
                        "input_data": tc.input_data,
                        "expected_output": tc.expected_output,
                        "marks_weight": tc.marks_weight,
                    }
                    for tc in q.test_cases.all()
                ]
                sandbox_res = SandboxExecutionClient.execute(
                    language=q.language or attempt.assignment.course.default_language or "python",
                    source_code=ans.code_submission,
                    test_cases=tc_list,
                )
                if not sandbox_res["available"]:
                    requires_manual = True
                    QuestionGradeDetail.objects.create(
                        grade=grade,
                        question=q,
                        student_answer_display=ans_display,
                        marks_available=max_marks,
                        marks_awarded=Decimal("0"),
                        is_correct=None,
                        grading_method="pending_manual",
                        feedback=sandbox_res["stderr"],
                        topic_tested=topic_name,
                        suggested_revision_area=topic_name,
                        execution_status=sandbox_res["execution_status"],
                        stderr_output=sandbox_res["stderr"],
                    )
                    continue

                results = sandbox_res.get("results") or []
                total_weight = sum(int(r.get("marks_weight", 1)) for r in results) or 1
                passed_weight = sum(
                    int(r.get("marks_weight", 1)) for r in results if r.get("passed")
                )
                passed_cnt = sum(1 for r in results if r.get("passed"))
                failed_cnt = len(results) - passed_cnt
                awarded = (Decimal(max_marks) * Decimal(passed_weight) / Decimal(total_weight)).quantize(Decimal("0.01"))
                all_passed = len(results) > 0 and failed_cnt == 0
                if all_passed:
                    correct_count += 1
                else:
                    incorrect_count += 1
                total_awarded += awarded

                expected_summary = "\n".join(
                    f"{r.get('name', 'Case')}: {r.get('expected_output', '')}" for r in results
                )
                actual_summary = "\n".join(
                    f"{r.get('name', 'Case')}: {r.get('stdout', '')} ({'PASS' if r.get('passed') else 'FAIL'})"
                    for r in results
                )
                QuestionGradeDetail.objects.create(
                    grade=grade,
                    question=q,
                    student_answer_display=ans_display,
                    marks_available=max_marks,
                    marks_awarded=awarded,
                    is_correct=all_passed,
                    grading_method="sandbox_test_cases",
                    feedback=f"{passed_cnt}/{len(results)} test cases passed.",
                    topic_tested=topic_name,
                    suggested_revision_area="" if all_passed else topic_name,
                    test_cases_passed=passed_cnt,
                    test_cases_failed=failed_cnt,
                    expected_output=expected_summary,
                    actual_output=actual_summary,
                    stderr_output=sandbox_res.get("stderr", ""),
                    execution_status=sandbox_res.get("execution_status", "completed"),
                )

            else:
                # Theory / Code Analysis: AI suggestion (flagged for review) or manual review
                requires_manual = True
                api_key = getattr(settings, "OPENAI_API_KEY", "").strip()
                if api_key and actor:
                    try:
                        from ai_engine.services import AIEngineService

                        hint = AIEngineService.suggest_theory_grade(
                            q, ans.answer_text, actor=actor
                        )
                        suggested = Decimal(hint["suggested_marks"])
                        total_awarded += suggested
                        QuestionGradeDetail.objects.create(
                            grade=grade,
                            question=q,
                            student_answer_display=ans_display,
                            marks_available=max_marks,
                            marks_awarded=suggested,
                            is_correct=(suggested >= Decimal(max_marks) * Decimal("0.5")),
                            grading_method="ai_assisted_rubric",
                            is_ai_suggested=True,
                            feedback=f"[AI Suggestion — Instructor Review Required] {hint['explanation']}",
                            topic_tested=topic_name,
                            suggested_revision_area=", ".join(hint.get("improvement_areas", [])) or topic_name,
                        )
                        continue
                    except Exception:
                        pass

                QuestionGradeDetail.objects.create(
                    grade=grade,
                    question=q,
                    student_answer_display=ans_display,
                    marks_available=max_marks,
                    marks_awarded=Decimal("0"),
                    is_correct=None,
                    grading_method="pending_manual",
                    feedback="Awaiting instructor grading against rubric.",
                    topic_tested=topic_name,
                    suggested_revision_area=topic_name,
                )

        effective_total = total_available or attempt.total_marks or 100
        pct = ((total_awarded * Decimal("100")) / Decimal(effective_total)).quantize(Decimal("0.01"))
        passed_flag = float(pct) >= float(attempt.assignment.pass_mark)
        now = timezone.now()
        should_release = bool(release_if_objective and not requires_manual)

        grade.total_marks = effective_total
        grade.marks_obtained = total_awarded
        grade.percentage = pct
        grade.passed = passed_flag
        grade.correct_count = correct_count
        grade.incorrect_count = incorrect_count
        grade.unanswered_count = unanswered_count
        grade.requires_manual_review = requires_manual
        grade.review_released = should_release
        grade.graded_by = actor
        grade.graded_at = now
        if should_release:
            grade.released_by = actor
            grade.released_at = now
        grade.save()

        attempt.score = total_awarded
        attempt.total_marks = effective_total
        attempt.percentage = pct
        attempt.passed = passed_flag
        attempt.status = "graded"
        attempt.review_released = should_release
        attempt.save(
            update_fields=[
                "score",
                "total_marks",
                "percentage",
                "passed",
                "status",
                "review_released",
                "updated_at",
            ]
        )

        submission.status = "pending_review" if requires_manual else "graded"
        submission.save(update_fields=["status", "updated_at"])

        AuditService.log(
            action="ATTEMPT_GRADED",
            actor=actor,
            target_type="Grade",
            target_id=str(grade.id),
            request=request,
            metadata={
                "score": str(total_awarded),
                "total": effective_total,
                "requires_manual_review": requires_manual,
                "released": should_release,
            },
        )
        return grade

    @staticmethod
    @transaction.atomic
    def override_question_grade(
        grade: Grade,
        question_id,
        new_marks: Decimal,
        reason: str,
        feedback: str,
        actor,
        release_after: bool = True,
        request=None,
    ) -> Grade:
        CurriculumService.assert_course_manage_permission(actor, grade.attempt.assignment.course)
        detail = grade.question_details.filter(question_id=question_id).first()
        if not detail:
            raise ValidationError({"question": "Question grade detail not found in this attempt."})
        if new_marks < 0 or new_marks > detail.marks_available:
            raise ValidationError(
                {"marks": f"Marks must be between 0 and {detail.marks_available}."}
            )

        old_marks = detail.marks_awarded
        detail.marks_awarded = Decimal(new_marks)
        detail.is_correct = detail.marks_awarded >= (Decimal(detail.marks_available) * Decimal("0.5"))
        detail.grading_method = "manual_override"
        detail.is_ai_suggested = False
        if feedback:
            detail.feedback = feedback
        detail.save()

        # Recalculate aggregate grade cleanly
        details = list(grade.question_details.all())
        total_awarded = sum((d.marks_awarded for d in details), Decimal("0.00"))
        effective_total = grade.total_marks or 100
        pct = ((total_awarded * Decimal("100")) / Decimal(effective_total)).quantize(Decimal("0.01"))
        passed_flag = float(pct) >= float(grade.attempt.assignment.pass_mark)

        grade.marks_obtained = total_awarded
        grade.percentage = pct
        grade.passed = passed_flag
        grade.correct_count = sum(1 for d in details if d.is_correct is True)
        grade.incorrect_count = sum(1 for d in details if d.is_correct is False and d.grading_method != "unanswered")
        grade.requires_manual_review = any(d.grading_method == "pending_manual" for d in details)
        grade.graded_by = actor
        grade.graded_at = timezone.now()
        if release_after:
            grade.review_released = True
            grade.released_by = actor
            grade.released_at = timezone.now()
        grade.save()

        grade.attempt.score = total_awarded
        grade.attempt.percentage = pct
        grade.attempt.passed = passed_flag
        grade.attempt.review_released = grade.review_released
        grade.attempt.save(
            update_fields=["score", "percentage", "passed", "review_released", "updated_at"]
        )
        grade.submission.status = "graded"
        grade.submission.save(update_fields=["status", "updated_at"])

        AuditService.log(
            action="GRADE_OVERRIDDEN",
            actor=actor,
            target_type="Grade",
            target_id=str(grade.id),
            request=request,
            metadata={
                "question_id": str(question_id),
                "old_marks": str(old_marks),
                "new_marks": str(new_marks),
                "reason": reason,
            },
        )
        return grade

    @staticmethod
    @transaction.atomic
    def release_review(grade: Grade, actor, remarks: str = "", request=None) -> Grade:
        CurriculumService.assert_course_manage_permission(actor, grade.attempt.assignment.course)
        grade.review_released = True
        grade.released_by = actor
        grade.released_at = timezone.now()
        if remarks:
            grade.instructor_remarks = remarks
        grade.save()

        grade.attempt.review_released = True
        grade.attempt.save(update_fields=["review_released", "updated_at"])
        grade.submission.status = "graded"
        grade.submission.save(update_fields=["status", "updated_at"])

        AuditService.log(
            action="GRADE_REVIEW_RELEASED",
            actor=actor,
            target_type="Grade",
            target_id=str(grade.id),
            request=request,
        )
        return grade
