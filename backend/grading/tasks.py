from celery import shared_task
from submissions.models import AssignmentAttempt
from .services import GradingService


@shared_task(bind=True, max_retries=2, default_retry_delay=15)
def run_attempt_grading_task(self, attempt_id: str) -> str:
    attempt = AssignmentAttempt.objects.select_related("assignment__course").filter(pk=attempt_id).first()
    if not attempt or attempt.status == "in_progress":
        return "skipped"
    grade = GradingService.grade_attempt(attempt)
    return f"{grade.id}:{grade.marks_obtained}/{grade.total_marks}"
