from rest_framework import serializers
from .models import CourseCategory


class CourseCategorySerializer(serializers.ModelSerializer):
    course_count = serializers.SerializerMethodField()
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = CourseCategory
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "display_order",
            "is_active",
            "course_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_at", "course_count"]

    def get_course_count(self, obj: CourseCategory) -> int:
        return obj.courses.filter(status="published").count()
