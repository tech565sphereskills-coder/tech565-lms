from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from audit_logs.services import AuditService
from courses.models import Course
from .models import Enrollment


class EnrollmentService:
    @staticmethod
    @transaction.atomic
    def request_or_create_enrollment(
        student,
        course: Course,
        selected_level: str | None = None,
        payment_gateway: str = "manual",
        payment_reference: str = "",
        request=None,
    ) -> tuple[Enrollment, bool]:
        if course.status != "published":
            raise ValidationError({"course": "Cannot enroll in an unpublished course."})

        initial_status = "pending" if course.requires_manual_approval else "active"
        level = selected_level or student.skill_level or course.difficulty_level

        enrollment, created = Enrollment.objects.get_or_create(
            student=student,
            course=course,
            defaults={
                "selected_level": level,
                "status": initial_status,
                "payment_gateway": payment_gateway,
                "payment_reference": payment_reference,
            },
        )
        if not created and selected_level and enrollment.selected_level != selected_level:
            enrollment.selected_level = selected_level
            enrollment.save(update_fields=["selected_level"])

        if created:
            EnrollmentService.recalculate_progress(enrollment)
            AuditService.log(
                action="ENROLLMENT_CREATED",
                actor=student,
                target_type="Enrollment",
                target_id=str(enrollment.id),
                request=request,
                metadata={"course": course.slug, "status": enrollment.status},
            )
        return enrollment, created

    @staticmethod
    def recalculate_progress(enrollment: Enrollment) -> Enrollment:
        from lessons.models import Lesson, LessonProgress

        total_lessons = Lesson.objects.filter(
            topic__module__course=enrollment.course,
            publication_status="published",
        ).count()
        completed_count = LessonProgress.objects.filter(
            enrollment=enrollment,
            is_completed=True,
            lesson__publication_status="published",
        ).count()

        pct = round((completed_count * 100) / total_lessons) if total_lessons > 0 else 0
        enrollment.total_lessons_count = total_lessons
        enrollment.completed_lessons_count = completed_count
        enrollment.progress_percentage = min(100, max(0, pct))
        if total_lessons > 0 and completed_count >= total_lessons:
            enrollment.status = "completed"
        elif enrollment.status == "completed":
            enrollment.status = "active"
        enrollment.save(
            update_fields=[
                "total_lessons_count",
                "completed_lessons_count",
                "progress_percentage",
                "status",
                "last_accessed_lesson",
                "updated_at",
            ]
        )
        return enrollment

    @staticmethod
    @transaction.atomic
    def approve_enrollment(
        enrollment: Enrollment, actor, remarks: str = "", request=None
    ) -> Enrollment:
        enrollment.status = "active"
        enrollment.approved_by = actor
        enrollment.approved_at = timezone.now()
        if remarks:
            enrollment.remarks = remarks
        enrollment.save()
        AuditService.log(
            action="ENROLLMENT_APPROVED",
            actor=actor,
            target_type="Enrollment",
            target_id=str(enrollment.id),
            request=request,
        )
        return enrollment

    @staticmethod
    @transaction.atomic
    def reject_enrollment(
        enrollment: Enrollment, actor, remarks: str = "", request=None
    ) -> Enrollment:
        enrollment.status = "rejected"
        if remarks:
            enrollment.remarks = remarks
        enrollment.save()
        AuditService.log(
            action="ENROLLMENT_REJECTED",
            actor=actor,
            target_type="Enrollment",
            target_id=str(enrollment.id),
            request=request,
        )
        return enrollment
