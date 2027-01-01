from celery import shared_task
from .services import SubmissionService


@shared_task
def auto_submit_expired_attempts_task() -> int:
    """Periodic Celery task finalizing timed attempts past server expiration."""
    return SubmissionService.sweep_expired_attempts()
