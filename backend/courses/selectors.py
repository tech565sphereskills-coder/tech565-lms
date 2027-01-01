from django.db.models import Q
from .models import Course


class CourseSelector:
    @staticmethod
    def list_visible_for_user(user):
        qs = Course.objects.select_related("category", "instructor").all()
        if user and user.is_authenticated:
            if user.role == "admin" or user.is_superuser:
                return qs
            if user.role == "instructor":
                return qs.filter(Q(status="published") | Q(instructor=user))
        return qs.filter(status="published")

    @staticmethod
    def get_by_slug_or_id(identifier: str) -> Course | None:
        return (
            Course.objects.select_related("category", "instructor")
            .filter(Q(slug=identifier) | Q(external_id=identifier) | Q(id=identifier))
            .first()
        )
