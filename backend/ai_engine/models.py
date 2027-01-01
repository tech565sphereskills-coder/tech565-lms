from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course
from curriculum.models import Module, Topic


class AIGenerationJob(BaseUUIDModel):
    JOB_STATUS_CHOICES = [
        ("queued", "Queued"),
        ("running", "Running"),
        ("completed", "Completed"),
        ("failed", "Failed"),
    ]

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_generation_jobs",
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="ai_generation_jobs",
    )
    module = models.ForeignKey(
        Module,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ai_generation_jobs",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ai_generation_jobs",
    )
    topic_prompt = models.CharField(max_length=255)
    difficulty = models.CharField(max_length=20, default="Beginner")
    question_types = models.JSONField(default=list)
    number_of_questions = models.PositiveIntegerField(default=5)
    total_marks = models.PositiveIntegerField(default=100)
    model_name = models.CharField(max_length=80, default="gpt-4o-mini")
    status = models.CharField(
        max_length=20,
        choices=JOB_STATUS_CHOICES,
        default="queued",
        db_index=True,
    )
    celery_task_id = models.CharField(max_length=120, blank=True, default="")
    raw_response = models.JSONField(null=True, blank=True)
    error_message = models.TextField(blank=True, default="")
    generated_question_ids = models.JSONField(default=list)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["requested_by", "status"])]

    def __str__(self) -> str:
        return f"AIJob({self.course.title} / {self.topic_prompt} — {self.status})"
