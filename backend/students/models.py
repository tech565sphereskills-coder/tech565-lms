from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel


class StudentProfile(BaseUUIDModel):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    learning_preference = models.CharField(
        max_length=40,
        default="One-on-One Mentorship",
    )
    skill_level = models.CharField(max_length=20, default="Beginner")
    selected_course_slug = models.CharField(max_length=120, blank=True, default="")
    bio = models.TextField(blank=True, default="")
    location = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"StudentProfile({self.user.email})"
