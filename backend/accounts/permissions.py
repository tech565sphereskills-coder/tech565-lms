from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """Allows access only to authenticated Admin users."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role == "admin" or user.is_superuser)
        )


class IsInstructorOrAdminRole(permissions.BasePermission):
    """Allows access to authenticated Instructors or Admins."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role in ("instructor", "admin") or user.is_superuser)
        )
