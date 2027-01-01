from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from enrollments.services import EnrollmentService
from .models import Lesson, LessonProgress


class LessonService:
    @staticmethod
    def create_lesson(validated_data: dict, actor, request=None) -> Lesson:
        CurriculumService.assert_course_manage_permission(
            actor, validated_data["topic"].module.course
        )
        lesson = Lesson.objects.create(**validated_data)
        AuditService.log(
            action="LESSON_CREATED",
            actor=actor,
            target_type="Lesson",
            target_id=str(lesson.id),
            request=request,
        )
        return lesson

    @staticmethod
    def mark_lesson_progress(
        student, lesson: Lesson, completed: bool = True, time_spent_seconds: int = 0
    ) -> tuple[LessonProgress, Enrollment]:
        course = lesson.topic.module.course
        enrollment = Enrollment.objects.filter(
            student=student,
            course=course,
            status__in=("approved", "active", "completed"),
        ).first()
        if not enrollment:
            raise PermissionDenied("Active enrollment is required before tracking lesson progress.")

        progress_row, _ = LessonProgress.objects.get_or_create(
            student=student,
            lesson=lesson,
            defaults={"enrollment": enrollment},
        )
        progress_row.enrollment = enrollment
        progress_row.is_completed = completed
        progress_row.completed_at = timezone.now() if completed else None
        if time_spent_seconds > 0:
            progress_row.time_spent_seconds += time_spent_seconds
        progress_row.save()

        enrollment.last_accessed_lesson = lesson
        updated_enrollment = EnrollmentService.recalculate_progress(enrollment)
        return progress_row, updated_enrollment
