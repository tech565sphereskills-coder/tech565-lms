from django.utils.text import slugify
from audit_logs.services import AuditService
from .models import Course


class CourseService:
    @staticmethod
    def create_course(validated_data: dict, actor=None, request=None) -> Course:
        if not validated_data.get("slug"):
            base_slug = slugify(validated_data["title"])
            slug = base_slug
            idx = 2
            while Course.objects.filter(slug=slug).exists():
                slug = f"{base_slug}-{idx}"
                idx += 1
            validated_data["slug"] = slug

        course = Course.objects.create(**validated_data)
        AuditService.log(
            action="COURSE_CREATED",
            actor=actor,
            target_type="Course",
            target_id=str(course.id),
            request=request,
            metadata={"title": course.title},
        )
        return course

    @staticmethod
    def update_course(course: Course, validated_data: dict, actor=None, request=None) -> Course:
        for attr, val in validated_data.items():
            setattr(course, attr, val)
        course.save()
        AuditService.log(
            action="COURSE_UPDATED",
            actor=actor,
            target_type="Course",
            target_id=str(course.id),
            request=request,
            metadata={"title": course.title},
        )
        return course
