from rest_framework.exceptions import PermissionDenied
from audit_logs.services import AuditService
from .models import Module, Topic


class CurriculumService:
    @staticmethod
    def assert_course_manage_permission(user, course) -> None:
        if user.role == "admin" or user.is_superuser:
            return
        if user.role == "instructor" and course.instructor_id == user.id:
            return
        raise PermissionDenied("Only administrators or the assigned course instructor can modify curriculum.")

    @staticmethod
    def create_module(validated_data: dict, actor, request=None) -> Module:
        CurriculumService.assert_course_manage_permission(actor, validated_data["course"])
        module = Module.objects.create(**validated_data)
        AuditService.log(
            action="MODULE_CREATED",
            actor=actor,
            target_type="Module",
            target_id=str(module.id),
            request=request,
        )
        return module

    @staticmethod
    def create_topic(validated_data: dict, actor, request=None) -> Topic:
        CurriculumService.assert_course_manage_permission(
            actor, validated_data["module"].course
        )
        topic = Topic.objects.create(**validated_data)
        AuditService.log(
            action="TOPIC_CREATED",
            actor=actor,
            target_type="Topic",
            target_id=str(topic.id),
            request=request,
        )
        return topic
