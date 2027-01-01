from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from certificates.models import Certificate


class PaymentSettings(BaseUUIDModel):
    """Admin-configurable certificate fee & verified TECH565 Moniepoint account."""

    certificate_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    bank_name = models.CharField(max_length=80, default="Moniepoint", editable=False)
    account_number = models.CharField(max_length=20, default="8103273004", editable=False)
    account_name = models.CharField(
        max_length=120, default="TECH565SPHERESKILLS", editable=False
    )

    class Meta:
        verbose_name_plural = "Payment Settings"

    @classmethod
    def get_settings(cls) -> "PaymentSettings":
        obj = cls.objects.first()
        if not obj:
            obj = cls.objects.create(certificate_fee=0)
        return obj


class CertificatePayment(BaseUUIDModel):
    STATUS_CHOICES = [
        ("pending", "Pending Receipt Upload"),
        ("under_review", "Under Admin Review"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]
    GATEWAY_CHOICES = [
        ("moniepoint_manual", "Moniepoint Manual Transfer"),
        ("paystack", "Paystack"),
        ("flutterwave", "Flutterwave"),
    ]
    PURPOSE_CHOICES = [
        ("certificate", "Certificate Processing Fee"),
        ("course", "Course Tuition Fee"),
        ("missed_class_fee", "25% Missed-Class / Extension Fee"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="certificate_payments",
    )
    certificate = models.ForeignKey(
        Certificate,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="payments",
    )
    course = models.ForeignKey(
        "courses.Course",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="course_payments",
    )
    enrollment = models.ForeignKey(
        "enrollments.Enrollment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="attendance_fee_payments",
    )
    purpose = models.CharField(
        max_length=24,
        choices=PURPOSE_CHOICES,
        default="certificate",
    )
    payment_gateway = models.CharField(
        max_length=24,
        choices=GATEWAY_CHOICES,
        default="moniepoint_manual",
        db_index=True,
    )
    gateway_reference = models.CharField(
        max_length=160,
        blank=True,
        default="",
        db_index=True,
    )
    gateway_checkout_url = models.URLField(max_length=500, blank=True, default="")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    bank_name = models.CharField(max_length=80, default="Moniepoint")
    account_number = models.CharField(max_length=20, default="8103273004")
    account_name = models.CharField(max_length=120, default="TECH565SPHERESKILLS")
    transaction_reference = models.CharField(max_length=120, blank=True, default="")
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default="pending",
        db_index=True,
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_certificate_payments",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    admin_remarks = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["student", "status"])]

    def __str__(self) -> str:
        target = (
            self.certificate.certificate_id
            if self.certificate_id
            else (self.course.title if self.course_id else self.gateway_reference)
        )
        return f"Payment({target} — {self.status})"


class PaymentReceipt(BaseUUIDModel):
    payment = models.ForeignKey(
        CertificatePayment,
        on_delete=models.CASCADE,
        related_name="receipts",
    )
    receipt_file = models.FileField(upload_to="payments/receipts/")
    original_filename = models.CharField(max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-uploaded_at"]
