from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from curriculum.models import Topic


class Lesson(BaseUUIDModel):
    PUBLICATION_STATUS = [
        ("draft", "Draft"),
        ("published", "Published"),
    ]

    topic = models.ForeignKey(
        Topic,
        on_delete=models.CASCADE,
        related_name="lessons",
    )
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default="")
    text_content = models.TextField(blank=True, default="")
    video_url = models.URLField(blank=True, default="")
    code_examples = models.JSONField(default=list)
    attachments = models.JSONField(default=list)
    estimated_duration_minutes = models.PositiveIntegerField(default=30)
    display_order = models.PositiveIntegerField(default=1)
    publication_status = models.CharField(
        max_length=20,
        choices=PUBLICATION_STATUS,
        default="published",
        db_index=True,
    )

    class Meta:
        ordering = ["display_order", "created_at"]

    def __str__(self) -> str:
        return self.title


class LessonProgress(BaseUUIDModel):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="lesson_progress_records",
    )
    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="progress_records",
    )
    enrollment = models.ForeignKey(
        "enrollments.Enrollment",
        on_delete=models.CASCADE,
        related_name="lesson_progress_records",
    )
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    time_spent_seconds = models.PositiveIntegerField(default=0)
    last_accessed_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("student", "lesson")
        ordering = ["-last_accessed_at"]
        indexes = [models.Index(fields=["enrollment", "is_completed"])]

    def __str__(self) -> str:
        return f"{self.student.email} — {self.lesson.title} ({'done' if self.is_completed else 'open'})"
