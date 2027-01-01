from rest_framework import serializers
from categories.models import CourseCategory
from .models import Course


class CourseSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    instructor_name = serializers.SerializerMethodField()
    total_lessons = serializers.SerializerMethodField()
    level = serializers.CharField(source="difficulty_level", read_only=True)
    overview = serializers.CharField(source="description", read_only=True)

    class Meta:
        model = Course
        fields = [
            "id",
            "external_id",
            "title",
            "slug",
            "short_description",
            "description",
            "overview",
            "category",
            "category_name",
            "category_slug",
            "image",
            "image_url",
            "difficulty_level",
            "level",
            "duration",
            "learning_objectives",
            "requirements",
            "topics_summary",
            "instructor",
            "instructor_name",
            "status",
            "price",
            "price_display",
            "is_featured",
            "is_programming",
            "default_language",
            "requires_manual_approval",
            "total_lessons",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "total_lessons"]

    def get_instructor_name(self, obj: Course) -> str:
        if obj.instructor:
            return f"{obj.instructor.first_name} {obj.instructor.last_name}".strip()
        return "Oludare Micheal"

    def get_total_lessons(self, obj: Course) -> int:
        from lessons.models import Lesson

        return Lesson.objects.filter(
            topic__module__course=obj,
            publication_status="published",
        ).count()


class CourseWriteSerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    category = serializers.PrimaryKeyRelatedField(queryset=CourseCategory.objects.all())

    class Meta:
        model = Course
        fields = [
            "external_id",
            "title",
            "slug",
            "short_description",
            "description",
            "category",
            "image",
            "image_url",
            "difficulty_level",
            "duration",
            "learning_objectives",
            "requirements",
            "topics_summary",
            "instructor",
            "status",
            "price",
            "price_display",
            "is_featured",
            "is_programming",
            "default_language",
            "requires_manual_approval",
        ]
