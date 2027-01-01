from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from learning_materials.serializers import LearningMaterialSerializer
from .models import Lesson, LessonProgress


class LessonSerializer(serializers.ModelSerializer):
    course_id = serializers.UUIDField(source="topic.module.course_id", read_only=True)
    module_id = serializers.UUIDField(source="topic.module_id", read_only=True)
    materials = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = [
            "id",
            "topic",
            "module_id",
            "course_id",
            "title",
            "description",
            "text_content",
            "video_url",
            "code_examples",
            "attachments",
            "materials",
            "estimated_duration_minutes",
            "display_order",
            "publication_status",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "course_id", "module_id", "materials"]

    @extend_schema_field(LearningMaterialSerializer(many=True))
    def get_materials(self, obj: Lesson):
        return LearningMaterialSerializer(obj.materials.all(), many=True).data


class LessonProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = LessonProgress
        fields = [
            "id",
            "student",
            "lesson",
            "enrollment",
            "is_completed",
            "completed_at",
            "time_spent_seconds",
            "last_accessed_at",
        ]
        read_only_fields = fields


class LessonCompleteRequestSerializer(serializers.Serializer):
    time_spent_seconds = serializers.IntegerField(min_value=0, required=False, default=0)
