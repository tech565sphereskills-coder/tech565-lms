from django.contrib import admin
from .models import AIGenerationJob


@admin.register(AIGenerationJob)
class AIGenerationJobAdmin(admin.ModelAdmin):
    list_display = ("topic_prompt", "course", "difficulty", "status", "requested_by", "created_at")
    list_filter = ("status", "difficulty")
