from enrollments.models import Enrollment
from .models import Assignment


class AssignmentSelector:
    @staticmethod
    def list_visible_for_user(user):
        qs = Assignment.objects.select_related(
            "course", "module", "topic", "lesson", "created_by"
        ).prefetch_related("question_links")
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(course__instructor=user)
        enrolled_course_ids = Enrollment.objects.filter(
            student=user,
            status__in=("approved", "active", "completed"),
        ).values_list("course_id", flat=True)
        return qs.filter(
            course_id__in=enrolled_course_ids,
            publication_status="published",
        )
