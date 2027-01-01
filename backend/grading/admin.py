from django.contrib import admin
from .models import Grade, QuestionGradeDetail


class QuestionGradeDetailInline(admin.TabularInline):
    model = QuestionGradeDetail
    extra = 0


@admin.register(Grade)
class GradeAdmin(admin.ModelAdmin):
    list_display = (
        "attempt",
        "marks_obtained",
        "total_marks",
        "percentage",
        "passed",
        "requires_manual_review",
        "review_released",
    )
    list_filter = ("passed", "requires_manual_review", "review_released")
    inlines = [QuestionGradeDetailInline]
