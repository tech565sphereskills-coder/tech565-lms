from celery import shared_task
from django.core.mail import send_mail


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def send_transactional_email_task(self, subject: str, message: str, recipient_email: str) -> bool:
    """Asynchronous transactional email dispatcher with retry support."""
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=None,
            recipient_list=[recipient_email],
            fail_silently=False,
        )
        return True
    except Exception as exc:
        raise self.retry(exc=exc)
