from celery import shared_task
from .services import ExaminationService


@shared_task
def auto_submit_expired_exam_attempts_task() -> int:
    return ExaminationService.sweep_expired_exam_attempts()
