import uuid
from django.db import models


class BaseUUIDModel(models.Model):
    """Abstract base model with UUID primary key and audit timestamps."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SiteSettings(BaseUUIDModel):
    """Admin-managed website CMS content & global LMS system flags."""

    organization_name = models.CharField(
        max_length=160, default="TECH565 SPHERE SKILLS"
    )
    hero_title = models.CharField(
        max_length=220, default="Unlock Your Potential."
    )
    hero_highlight = models.CharField(
        max_length=220, default="Build Your Future in Technology."
    )
    hero_subtitle = models.TextField(
        default="Learn in-demand technology skills, develop real-world projects and gain the confidence to succeed in today's digital world."
    )
    lead_profile = models.CharField(
        max_length=220,
        default="Oludare Micheal — Full-Stack Developer • 15 Years Experience",
    )
    contact_email = models.EmailField(default="tech565sphereskills@gmail.com")
    contact_phone = models.CharField(max_length=40, default="+2349143483411")
    allow_self_enrollment = models.BooleanField(default=True)
    auto_publish_ai_questions = models.BooleanField(default=False)

    class Meta:
        verbose_name_plural = "Site Settings"

    @classmethod
    def get_settings(cls) -> "SiteSettings":
        obj = cls.objects.first()
        if not obj:
            obj = cls.objects.create()
        return obj
