from django.contrib import admin
from .models import AssignmentAttempt, StudentAnswer, Submission


@admin.register(AssignmentAttempt)
class AssignmentAttemptAdmin(admin.ModelAdmin):
    list_display = ("student", "assignment", "attempt_number", "status", "started_at", "expires_at")
    list_filter = ("status", "is_auto_submitted")


@admin.register(StudentAnswer)
class StudentAnswerAdmin(admin.ModelAdmin):
    list_display = ("attempt", "question", "last_saved_at")


@admin.register(Submission)
class SubmissionAdmin(admin.ModelAdmin):
    list_display = ("student", "assignment", "submission_type", "status", "submitted_at")
    list_filter = ("submission_type", "status")
