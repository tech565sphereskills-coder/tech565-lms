from rest_framework import permissions


class IsAdminOrAssignedInstructor(permissions.BasePermission):
    """
    Administrators can manage any course.
    Instructors can inspect/edit only courses explicitly assigned to them.
    """

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role in ("admin", "instructor") or user.is_superuser)
        )

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if user.role == "admin" or user.is_superuser:
            return True
        if request.method == "DELETE":
            return False
        return obj.instructor_id == user.id
