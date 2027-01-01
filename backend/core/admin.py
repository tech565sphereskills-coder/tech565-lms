from django.contrib import admin
from .models import SiteSettings


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    list_display = (
        "organization_name",
        "contact_email",
        "allow_self_enrollment",
        "auto_publish_ai_questions",
        "updated_at",
    )
