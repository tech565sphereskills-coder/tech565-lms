from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from assignments.models import Assignment
from audit_logs.services import AuditService
from enrollments.models import Enrollment
from question_bank.models import Question, QuestionOption
from .models import AssignmentAttempt, StudentAnswer, Submission


class SubmissionService:
    @staticmethod
    @transaction.atomic
    def start_attempt(student, assignment: Assignment, request=None) -> AssignmentAttempt:
        now = timezone.now()
        if assignment.publication_status != "published":
            raise PermissionDenied("Assignment is not currently published.")
        if assignment.start_date and now < assignment.start_date:
            raise ValidationError({"detail": "Assignment has not opened yet."})
        if assignment.deadline and now > assignment.deadline:
            raise ValidationError({"detail": "Assignment deadline has already passed."})

        enrolled = Enrollment.objects.filter(
            student=student,
            course=assignment.course,
            status__in=("approved", "active", "completed"),
        ).exists()
        if not enrolled:
            raise PermissionDenied("Active enrollment is required before starting this assignment.")

        existing_active = (
            AssignmentAttempt.objects.select_for_update()
            .filter(student=student, assignment=assignment, status="in_progress")
            .order_by("-attempt_number")
            .first()
        )
        if existing_active:
            if now <= existing_active.expires_at:
                return existing_active
            # Expired active attempt: auto-submit before deciding new attempt eligibility
            SubmissionService.submit_attempt(
                existing_active, student=student, auto=True, request=request
            )

        total_attempts = AssignmentAttempt.objects.filter(
            student=student, assignment=assignment
        ).count()
        if total_attempts >= assignment.maximum_attempts:
            raise ValidationError(
                {"detail": f"Maximum attempts ({assignment.maximum_attempts}) reached."}
            )

        links = list(
            assignment.question_links.select_related("question").order_by("order")
        )
        if not links:
            raise ValidationError({"detail": "Assignment has no linked questions."})

        question_ids = [str(link.question_id) for link in links]
        computed_total = sum(link.marks_override or link.question.marks for link in links)
        expires_at = now + timedelta(minutes=max(1, assignment.duration_minutes))

        attempt = AssignmentAttempt.objects.create(
            student=student,
            assignment=assignment,
            attempt_number=total_attempts + 1,
            started_at=now,
            expires_at=expires_at,
            status="in_progress",
            selected_question_ids=question_ids,
            total_marks=assignment.total_marks or computed_total,
        )
        AuditService.log(
            action="ATTEMPT_STARTED",
            actor=student,
            target_type="AssignmentAttempt",
            target_id=str(attempt.id),
            request=request,
            metadata={"assignment": str(assignment.id), "attempt": attempt.attempt_number},
        )
        return attempt

    @staticmethod
    def save_answer(
        attempt: AssignmentAttempt,
        student,
        question_id,
        selected_option_id=None,
        answer_text: str = "",
        code_submission: str = "",
        request=None,
    ) -> StudentAnswer:
        if attempt.student_id != student.id:
            raise PermissionDenied("You cannot modify another student's attempt.")

        # Expiry guard runs outside the answer-write transaction so auto-submission commits cleanly.
        fresh = AssignmentAttempt.objects.get(pk=attempt.pk)
        if fresh.status != "in_progress":
            raise ValidationError({"detail": "Cannot save answers after attempt submission."})

        if timezone.now() > fresh.expires_at:
            SubmissionService.submit_attempt(fresh, student=student, auto=True, request=request)
            raise ValidationError(
                {
                    "detail": "Time expired — previously saved answers were automatically submitted.",
                    "auto_submitted": True,
                }
            )

        with transaction.atomic():
            locked = AssignmentAttempt.objects.select_for_update().get(pk=attempt.pk)
            if locked.status != "in_progress":
                raise ValidationError({"detail": "Cannot save answers after attempt submission."})

            q_str = str(question_id)
            if q_str not in [str(x) for x in (locked.selected_question_ids or [])]:
                raise ValidationError({"question": "Question does not belong to this attempt."})

            question = Question.objects.get(pk=question_id)
            if selected_option_id:
                if not QuestionOption.objects.filter(pk=selected_option_id, question=question).exists():
                    raise ValidationError({"selected_option_id": "Option does not belong to this question."})

            answer, _ = StudentAnswer.objects.update_or_create(
                attempt=locked,
                question=question,
                defaults={
                    "selected_option_id": selected_option_id,
                    "answer_text": answer_text,
                    "code_submission": code_submission,
                },
            )
            return answer

    @staticmethod
    @transaction.atomic
    def submit_attempt(
        attempt: AssignmentAttempt,
        student=None,
        auto: bool = False,
        idempotency_key: str = "",
        request=None,
    ) -> Submission:
        locked = AssignmentAttempt.objects.select_for_update().get(pk=attempt.pk)
        if student and locked.student_id != student.id:
            raise PermissionDenied("You cannot submit another student's attempt.")

        # Idempotent safeguard: returning existing submission if already submitted
        if locked.status != "in_progress":
            existing = Submission.objects.filter(attempt=locked).first()
            if existing:
                return existing

        now = timezone.now()
        expired = auto or (now > locked.expires_at)
        locked.is_auto_submitted = expired
        locked.status = "auto_submitted" if expired else "submitted"
        locked.submitted_at = min(now, locked.expires_at) if expired else now
        locked.save(update_fields=["is_auto_submitted", "status", "submitted_at", "updated_at"])

        submission, created = Submission.objects.get_or_create(
            attempt=locked,
            defaults={
                "student": locked.student,
                "assignment": locked.assignment,
                "submitted_at": locked.submitted_at,
                "submission_type": "auto_expired" if expired else "manual",
                "status": "submitted",
                "idempotency_key": idempotency_key,
            },
        )
        if created:
            AuditService.log(
                action="ATTEMPT_AUTO_SUBMITTED" if expired else "ATTEMPT_SUBMITTED",
                actor=locked.student,
                target_type="Submission",
                target_id=str(submission.id),
                request=request,
            )
            attempt_id_str = str(locked.id)

            def _queue_grading():
                from grading.tasks import run_attempt_grading_task

                run_attempt_grading_task.delay(attempt_id_str)

            transaction.on_commit(_queue_grading)
        return submission

    @staticmethod
    def sweep_expired_attempts() -> int:
        now = timezone.now()
        expired_qs = AssignmentAttempt.objects.filter(
            status="in_progress",
            expires_at__lte=now,
        )
        count = 0
        for attempt in expired_qs:
            SubmissionService.submit_attempt(attempt, auto=True)
            count += 1
        return count
