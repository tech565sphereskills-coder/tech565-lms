import secrets
from django.conf import settings
from django.db import models
from django.utils import timezone
from core.models import BaseUUIDModel
from courses.models import Course
from enrollments.models import Enrollment


def generate_certificate_identifier() -> str:
    """Unpredictable 12-hex-char identifier preventing sequential enumeration."""
    year = timezone.localdate().year
    token = secrets.token_hex(6).upper()
    return f"TECH565-{year}-{token}"


class CertificateEligibilityRule(BaseUUIDModel):
    course = models.OneToOneField(
        Course,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="certificate_rule",
    )
    min_lesson_completion_percentage = models.PositiveIntegerField(default=100)
    require_assignments_passed = models.BooleanField(default=True)
    require_final_exam_passed = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        target = self.course.title if self.course else "Platform Default"
        return f"CertRule({target})"


class Certificate(BaseUUIDModel):
    STATUS_CHOICES = [
        ("eligible_unpaid", "Eligible — Payment Required"),
        ("pending_payment_verification", "Pending Admin Payment Verification"),
        ("issued", "Issued & Approved"),
        ("revoked", "Revoked"),
    ]
    EMAIL_STATUS_CHOICES = [
        ("not_sent", "Not Sent"),
        ("queued", "Queued"),
        ("sent", "Sent"),
        ("failed", "Failed"),
    ]

    certificate_id = models.CharField(
        max_length=48,
        unique=True,
        default=generate_certificate_identifier,
        db_index=True,
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="certificates",
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="certificates",
    )
    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        related_name="certificates",
    )
    student_name = models.CharField(max_length=220)
    course_title = models.CharField(max_length=220)
    training_topics = models.JSONField(default=list)
    completion_date = models.DateField(default=timezone.localdate)
    issuer_signatory = models.CharField(max_length=160, default="Oludare Micheal")
    issuer_role = models.CharField(
        max_length=200,
        default="Director of Engineering, TECH565 SPHERE SKILLS",
    )
    status = models.CharField(
        max_length=36,
        choices=STATUS_CHOICES,
        default="eligible_unpaid",
        db_index=True,
    )
    pdf_file = models.FileField(
        upload_to="certificates/pdfs/",
        null=True,
        blank=True,
    )
    qr_code_image = models.ImageField(
        upload_to="certificates/qr/",
        null=True,
        blank=True,
    )
    email_sent_status = models.CharField(
        max_length=20,
        choices=EMAIL_STATUS_CHOICES,
        default="not_sent",
    )
    email_sent_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.TextField(blank=True, default="")

    class Meta:
        unique_together = ("student", "course")
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.certificate_id} ({self.student_name})"


class EmailDeliveryLog(BaseUUIDModel):
    STATUS_CHOICES = [
        ("queued", "Queued"),
        ("sent", "Sent"),
        ("failed", "Failed"),
    ]

    recipient_email = models.EmailField()
    subject = models.CharField(max_length=255)
    email_type = models.CharField(max_length=80, default="certificate_delivery")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="queued")
    attempts = models.PositiveIntegerField(default=0)
    error_message = models.TextField(blank=True, default="")
    related_certificate = models.ForeignKey(
        Certificate,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="email_logs",
    )
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
