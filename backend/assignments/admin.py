from django.contrib import admin
from .models import Assignment, AssignmentQuestionLink


class AssignmentQuestionLinkInline(admin.TabularInline):
    model = AssignmentQuestionLink
    extra = 1


@admin.register(Assignment)
class AssignmentAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "difficulty", "publication_status", "total_marks")
    list_filter = ("publication_status", "difficulty", "is_ai_generated")
    inlines = [AssignmentQuestionLinkInline]
