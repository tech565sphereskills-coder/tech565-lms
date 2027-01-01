from django.contrib import admin
from .models import Examination, ExaminationAttempt, ExaminationResult


@admin.register(Examination)
class ExaminationAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "total_questions", "pass_mark_percentage", "publication_status")
    list_filter = ("publication_status",)


@admin.register(ExaminationAttempt)
class ExaminationAttemptAdmin(admin.ModelAdmin):
    list_display = ("student", "examination", "attempt_number", "status", "started_at", "expires_at")


@admin.register(ExaminationResult)
class ExaminationResultAdmin(admin.ModelAdmin):
    list_display = ("student", "examination", "marks_obtained", "total_marks", "percentage", "passed")
    list_filter = ("passed",)
