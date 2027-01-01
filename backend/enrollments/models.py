from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course


class Enrollment(BaseUUIDModel):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("active", "Active"),
        ("completed", "Completed"),
        ("suspended", "Suspended"),
        ("rejected", "Rejected"),
    ]
    PAYMENT_GATEWAY_CHOICES = [
        ("free", "Free / Scholarship"),
        ("manual", "Manual Transfer"),
        ("paystack", "Paystack"),
        ("flutterwave", "Flutterwave"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    selected_level = models.CharField(max_length=32, default="Beginner")
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="active",
        db_index=True,
    )
    progress_percentage = models.PositiveIntegerField(default=0)
    completed_lessons_count = models.PositiveIntegerField(default=0)
    total_lessons_count = models.PositiveIntegerField(default=0)
    last_accessed_lesson = models.ForeignKey(
        "lessons.Lesson",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    payment_gateway = models.CharField(
        max_length=20,
        choices=PAYMENT_GATEWAY_CHOICES,
        default="manual",
    )
    payment_reference = models.CharField(max_length=120, blank=True, default="", db_index=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_enrollments",
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    timetable_start_date = models.DateField(null=True, blank=True)
    timetable_end_date = models.DateField(null=True, blank=True)
    timetable_notes = models.CharField(max_length=255, blank=True, default="")
    remarks = models.TextField(blank=True, default="")

    class Meta:
        unique_together = ("student", "course")
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["student", "status"])]

    def __str__(self) -> str:
        return f"{self.student.email} -> {self.course.title} ({self.status})"


class AttendanceRecord(BaseUUIDModel):
    STATUS_CHOICES = [
        ("scheduled", "Scheduled"),
        ("present", "Present"),
        ("absent", "Absent"),
        ("excused", "Excused"),
        ("makeup_unlocked", "Make-up Unlocked"),
    ]
    EXCUSE_STATUS_CHOICES = [
        ("none", "None"),
        ("pending", "Pending Review"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        related_name="attendance_records",
    )
    session_date = models.DateField(db_index=True)
    session_title = models.CharField(max_length=160)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="scheduled",
        db_index=True,
    )
    notes = models.TextField(blank=True, default="")
    excuse_reason = models.TextField(blank=True, default="")
    excuse_status = models.CharField(
        max_length=20,
        choices=EXCUSE_STATUS_CHOICES,
        default="none",
    )
    fee_required = models.BooleanField(default=False)
    makeup_fee_payment = models.ForeignKey(
        "payments.CertificatePayment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="attendance_records",
    )
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="marked_attendance_records",
    )
    marked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["session_date", "created_at"]
        indexes = [models.Index(fields=["enrollment", "session_date"])]

    def __str__(self) -> str:
        return f"Attendance({self.enrollment.student.email} | {self.session_date} | {self.status})"
