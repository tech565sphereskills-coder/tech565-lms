from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from .models import Module, Topic


class LessonOutlineSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    estimated_duration_minutes = serializers.IntegerField()
    display_order = serializers.IntegerField()
    publication_status = serializers.CharField()


class TopicPublicOutlineSerializer(serializers.ModelSerializer):
    lessons = serializers.SerializerMethodField()

    class Meta:
        model = Topic
        fields = ["id", "title", "description", "order", "lessons"]

    @extend_schema_field(LessonOutlineSerializer(many=True))
    def get_lessons(self, obj: Topic):
        qs = obj.lessons.filter(publication_status="published").order_by("display_order")
        return LessonOutlineSerializer(qs, many=True).data


class ModulePublicOutlineSerializer(serializers.ModelSerializer):
    topics = TopicPublicOutlineSerializer(many=True, read_only=True)

    class Meta:
        model = Module
        fields = ["id", "course", "title", "description", "order", "is_published", "topics"]


class TopicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Topic
        fields = ["id", "module", "title", "description", "order", "created_at"]
        read_only_fields = ["id", "created_at"]


class ModuleSerializer(serializers.ModelSerializer):
    topics = TopicSerializer(many=True, read_only=True)

    class Meta:
        model = Module
        fields = [
            "id",
            "course",
            "title",
            "description",
            "order",
            "is_published",
            "topics",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "topics"]
