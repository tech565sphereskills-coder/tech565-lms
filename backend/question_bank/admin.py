from django.contrib import admin
from .models import Question, QuestionOption, QuestionTestCase


class QuestionOptionInline(admin.TabularInline):
    model = QuestionOption
    extra = 1


class QuestionTestCaseInline(admin.TabularInline):
    model = QuestionTestCase
    extra = 1


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("question_type", "course", "difficulty", "marks", "approval_status", "is_ai_generated")
    list_filter = ("question_type", "difficulty", "approval_status", "is_ai_generated")
    inlines = [QuestionOptionInline, QuestionTestCaseInline]
