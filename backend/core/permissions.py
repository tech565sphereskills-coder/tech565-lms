from rest_framework import permissions


class IsStudent(permissions.BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.status == "active"
            and user.role == "student"
        )


class IsInstructor(permissions.BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.status == "active"
            and user.role == "instructor"
        )


class IsAdministrator(permissions.BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role == "admin" or user.is_superuser)
        )


class IsInstructorOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role in ("instructor", "admin") or user.is_superuser)
        )


class IsOwnerOrAdmin(permissions.BasePermission):
    """Object-level guard preventing cross-student private data access."""

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if user.role == "admin" or user.is_superuser:
            return True
        if hasattr(obj, "user_id"):
            return obj.user_id == user.id
        if hasattr(obj, "student_id"):
            return obj.student_id == user.id
        return obj == user
