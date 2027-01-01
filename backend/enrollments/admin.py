from django.contrib import admin
from .models import Enrollment


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("student", "course", "selected_level", "status", "progress_percentage")
    list_filter = ("status", "selected_level", "payment_gateway")
