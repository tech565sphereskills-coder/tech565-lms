from rest_framework import serializers
from .models import SiteSettings


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = (
            "id",
            "organization_name",
            "hero_title",
            "hero_highlight",
            "hero_subtitle",
            "lead_profile",
            "contact_email",
            "contact_phone",
            "allow_self_enrollment",
            "auto_publish_ai_questions",
            "updated_at",
        )
        read_only_fields = ("id", "updated_at")
