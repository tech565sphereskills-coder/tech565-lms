from django.contrib import admin
from .models import LearningMaterial


@admin.register(LearningMaterial)
class LearningMaterialAdmin(admin.ModelAdmin):
    list_display = ("title", "lesson", "file_type", "uploaded_by", "created_at")
    list_filter = ("file_type",)
