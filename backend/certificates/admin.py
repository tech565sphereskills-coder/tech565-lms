from django.contrib import admin
from .models import Certificate, CertificateEligibilityRule, EmailDeliveryLog


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ("certificate_id", "student_name", "course_title", "status", "email_sent_status")
    list_filter = ("status", "email_sent_status")
    search_fields = ("certificate_id", "student_name", "course_title")


@admin.register(CertificateEligibilityRule)
class CertificateEligibilityRuleAdmin(admin.ModelAdmin):
    list_display = (
        "course",
        "min_lesson_completion_percentage",
        "require_assignments_passed",
        "require_final_exam_passed",
    )


@admin.register(EmailDeliveryLog)
class EmailDeliveryLogAdmin(admin.ModelAdmin):
    list_display = ("recipient_email", "email_type", "status", "attempts", "sent_at")
    list_filter = ("status", "email_type")
