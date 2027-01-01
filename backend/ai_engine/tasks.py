from celery import shared_task
from .services import AIEngineService


@shared_task(bind=True, max_retries=2, default_retry_delay=15)
def run_question_generation_job_task(self, job_id: str) -> str:
    job = AIEngineService.execute_generation_job(job_id)
    return f"{job.id}:{job.status}"
