from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from lessons.models import Lesson


class LearningMaterial(BaseUUIDModel):
    FILE_TYPE_CHOICES = [
        ("PDF", "PDF"),
        ("ZIP", "ZIP"),
        ("Code", "Code"),
        ("Slides", "Slides"),
    ]

    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="materials",
    )
    title = models.CharField(max_length=200)
    file_type = models.CharField(max_length=20, choices=FILE_TYPE_CHOICES, default="PDF")
    file = models.FileField(upload_to="lessons/materials/", null=True, blank=True)
    external_url = models.URLField(blank=True, default="")
    size_label = models.CharField(max_length=40, blank=True, default="1.2 MB")
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_materials",
    )

    class Meta:
        ordering = ["created_at"]

    def __str__(self) -> str:
        return f"{self.title} ({self.file_type})"
