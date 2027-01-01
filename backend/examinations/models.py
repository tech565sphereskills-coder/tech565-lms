from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course


class Examination(BaseUUIDModel):
    PUBLICATION_STATUS_CHOICES = [
        ("draft", "Draft"),
        ("published", "Published"),
        ("archived", "Archived"),
    ]

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="examinations",
    )
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default="")
    instructions = models.JSONField(default=list)
    total_questions = models.PositiveIntegerField(default=30)
    duration_minutes = models.PositiveIntegerField(default=90)
    pass_mark_percentage = models.PositiveIntegerField(default=70)
    marks_per_question = models.PositiveIntegerField(default=10)
    attempt_limit = models.PositiveIntegerField(default=2)
    min_lesson_completion_percentage = models.PositiveIntegerField(default=100)
    require_published_assignments_passed = models.BooleanField(default=True)
    question_type_distribution = models.JSONField(default=dict)
    publication_status = models.CharField(
        max_length=20,
        choices=PUBLICATION_STATUS_CHOICES,
        default="published",
        db_index=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_examinations",
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.course.title} — {self.title}"


class ExaminationAttempt(BaseUUIDModel):
    STATUS_CHOICES = [
        ("in_progress", "In Progress"),
        ("submitted", "Submitted"),
        ("auto_submitted", "Auto Submitted"),
        ("graded", "Graded"),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="examination_attempts",
    )
    examination = models.ForeignKey(
        Examination,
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
    saved_answers = models.JSONField(default=dict)
    is_auto_submitted = models.BooleanField(default=False)

    class Meta:
        unique_together = ("student", "examination", "attempt_number")
        ordering = ["-started_at"]
        indexes = [
            models.Index(fields=["student", "examination", "status"]),
            models.Index(fields=["status", "expires_at"]),
        ]

    def __str__(self) -> str:
        return f"ExamAttempt #{self.attempt_number} ({self.student.email})"


class ExaminationResult(BaseUUIDModel):
    attempt = models.OneToOneField(
        ExaminationAttempt,
        on_delete=models.CASCADE,
        related_name="result_record",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="examination_results",
    )
    examination = models.ForeignKey(
        Examination,
        on_delete=models.CASCADE,
        related_name="results",
    )
    total_questions = models.PositiveIntegerField(default=0)
    correct_answers = models.PositiveIntegerField(default=0)
    incorrect_answers = models.PositiveIntegerField(default=0)
    unanswered_questions = models.PositiveIntegerField(default=0)
    marks_obtained = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    total_marks = models.PositiveIntegerField(default=100)
    percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    passed = models.BooleanField(default=False)
    topic_performance = models.JSONField(default=list)
    question_explanations = models.JSONField(default=list)
    revision_recommendations = models.JSONField(default=list)
    review_released = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"ExamResult({self.student.email} — {self.percentage}%)"
