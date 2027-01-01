from rest_framework import permissions
from enrollments.models import Enrollment


class CanAccessCourseLessons(permissions.BasePermission):
    """
    Students can access published lessons ONLY if they hold an approved/active/completed
    enrollment in that lesson's course. Pending/rejected/unenrolled students are blocked.
    """

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        course = obj.topic.module.course
        if user.role == "admin" or user.is_superuser:
            return True
        if user.role == "instructor":
            return course.instructor_id == user.id
        if obj.publication_status != "published":
            return False
        return Enrollment.objects.filter(
            student=user,
            course=course,
            status__in=("approved", "active", "completed"),
        ).exists()
