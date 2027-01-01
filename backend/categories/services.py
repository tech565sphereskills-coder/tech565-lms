from django.utils.text import slugify
from audit_logs.services import AuditService
from .models import CourseCategory


class CategoryService:
    @staticmethod
    def create_category(validated_data: dict, actor=None, request=None) -> CourseCategory:
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        category = CourseCategory.objects.create(**validated_data)
        AuditService.log(
            action="CATEGORY_CREATED",
            actor=actor,
            target_type="CourseCategory",
            target_id=str(category.id),
            request=request,
            metadata={"name": category.name},
        )
        return category

    @staticmethod
    def update_category(
        category: CourseCategory, validated_data: dict, actor=None, request=None
    ) -> CourseCategory:
        for attr, val in validated_data.items():
            setattr(category, attr, val)
        category.save()
        AuditService.log(
            action="CATEGORY_UPDATED",
            actor=actor,
            target_type="CourseCategory",
            target_id=str(category.id),
            request=request,
        )
        return category
