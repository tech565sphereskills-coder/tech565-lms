from django.contrib import admin
from .models import Course


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "difficulty_level", "status", "price", "is_featured")
    list_filter = ("status", "difficulty_level", "category", "is_featured")
    search_fields = ("title", "slug")
