from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel


class InstructorProfile(BaseUUIDModel):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="instructor_profile",
    )
    title = models.CharField(max_length=150, default="Technology Instructor")
    bio = models.TextField(blank=True, default="")
    years_of_experience = models.PositiveIntegerField(default=1)
    specialties = models.JSONField(default=list)

    class Meta:
        ordering = ["-years_of_experience", "-created_at"]

    def __str__(self) -> str:
        return f"InstructorProfile({self.user.email})"
