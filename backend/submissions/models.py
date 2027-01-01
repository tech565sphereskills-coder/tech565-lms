from django.conf import settings
from django.db import models
from assignments.models import Assignment
from core.models import BaseUUIDModel
from question_bank.models import Question


class AssignmentAttempt(BaseUUIDModel):
    STATUS_CHOICES = [
        ("in_progress", "In Progress"),
        ("submitted", "Submitted"),
        ("auto_submitted", "Auto Submitted"),
        ("graded", "Graded"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="assignment_attempts",
    )
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    attempt_number = models.PositiveIntegerField(default=1)
    started_at = models.DateTimeField()
    expires_at = models.DateTimeField()
    submitted_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default="in_progress",
        db_index=True,
    )
    selected_question_ids = models.JSONField(default=list)
    score = models.DecimalField(max_digits=7, decimal_places=2, null=True, blank=True)
    total_marks = models.PositiveIntegerField(default=100)
    percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    passed = models.BooleanField(null=True, blank=True)
    review_released = models.BooleanField(default=False)
    is_auto_submitted = models.BooleanField(default=False)

    class Meta:
        unique_together = ("student", "assignment", "attempt_number")
        ordering = ["-started_at"]
        indexes = [
            models.Index(fields=["student", "assignment", "status"]),
            models.Index(fields=["status", "expires_at"]),
        ]

    def __str__(self) -> str:
        return f"Attempt #{self.attempt_number} ({self.student.email} -> {self.assignment.title})"


class StudentAnswer(BaseUUIDModel):
    attempt = models.ForeignKey(
        AssignmentAttempt,
        on_delete=models.CASCADE,
        related_name="answers",
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.PROTECT,
        related_name="student_answers",
    )
    selected_option_id = models.UUIDField(null=True, blank=True)
    answer_text = models.TextField(blank=True, default="")
    code_submission = models.TextField(blank=True, default="")
    last_saved_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("attempt", "question")
        ordering = ["created_at"]


class Submission(BaseUUIDModel):
    SUBMISSION_TYPE_CHOICES = [
        ("manual", "Manual Submission"),
        ("auto_expired", "Auto Submitted on Expiry"),
    ]
    STATUS_CHOICES = [
        ("submitted", "Submitted"),
        ("pending_review", "Pending Review"),
        ("graded", "Graded"),
    ]

    attempt = models.OneToOneField(
        AssignmentAttempt,
        on_delete=models.CASCADE,
        related_name="submission_record",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    submitted_at = models.DateTimeField()
    submission_type = models.CharField(
        max_length=24,
        choices=SUBMISSION_TYPE_CHOICES,
        default="manual",
    )
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default="submitted",
        db_index=True,
    )
    idempotency_key = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["-submitted_at"]
        indexes = [models.Index(fields=["student", "assignment", "status"])]

    def __str__(self) -> str:
        return f"Submission({self.student.email} -> {self.assignment.title})"
