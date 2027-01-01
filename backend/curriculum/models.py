from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course


class Module(BaseUUIDModel):
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="modules",
    )
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default="")
    order = models.PositiveIntegerField(default=1)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self) -> str:
        return f"{self.course.title} — {self.title}"


class Topic(BaseUUIDModel):
    module = models.ForeignKey(
        Module,
        on_delete=models.CASCADE,
        related_name="topics",
    )
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default="")
    order = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self) -> str:
        return f"{self.module.title} — {self.title}"
