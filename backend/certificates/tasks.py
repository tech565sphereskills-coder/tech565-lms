from celery import shared_task
from django.conf import settings
from django.core.mail import EmailMessage
from django.utils import timezone
from .models import Certificate, EmailDeliveryLog
from .pdf_generator import build_certificate_assets


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def generate_and_email_certificate_task(self, certificate_pk: str) -> str:
    cert = Certificate.objects.select_related("student", "course").filter(pk=certificate_pk).first()
    if not cert or cert.status != "issued":
        return "skipped"

    pdf_bytes, _ = build_certificate_assets(cert)
    frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/")
    verify_url = f"{frontend_url}/verify-certificate?id={cert.certificate_id}"
    subject = f"Your Official TECH565 SPHERE SKILLS Certificate — {cert.course_title}"

    log = EmailDeliveryLog.objects.create(
        recipient_email=cert.student.email,
        subject=subject,
        email_type="certificate_delivery",
        status="queued",
        related_certificate=cert,
    )

    try:
        log.attempts += 1
        email = EmailMessage(
            subject=subject,
            body=(
                f"Congratulations {cert.student_name}!\n\n"
                f"Your certificate payment has been verified and your official credential "
                f"for {cert.course_title} is attached as a PDF.\n\n"
                f"Certificate ID: {cert.certificate_id}\n"
                f"Verify Online: {verify_url}\n"
            ),
            from_email=None,
            to=[cert.student.email],
        )
        email.attach(f"{cert.certificate_id}.pdf", pdf_bytes, "application/pdf")
        email.send(fail_silently=False)

        now = timezone.now()
        cert.email_sent_status = "sent"
        cert.email_sent_at = now
        cert.save(update_fields=["email_sent_status", "email_sent_at", "updated_at"])

        log.status = "sent"
        log.sent_at = now
        log.save(update_fields=["attempts", "status", "sent_at", "updated_at"])
        return f"sent:{cert.certificate_id}"
    except Exception as exc:
        log.status = "failed"
        log.error_message = str(exc)
        log.save(update_fields=["attempts", "status", "error_message", "updated_at"])
        cert.email_sent_status = "failed"
        cert.save(update_fields=["email_sent_status", "updated_at"])
        raise self.retry(exc=exc)
