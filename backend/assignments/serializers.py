from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from question_bank.serializers import QuestionFullSerializer, QuestionStudentSerializer
from .models import Assignment


class AssignmentSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="course.title", read_only=True)
    question_ids = serializers.ListField(
        child=serializers.UUIDField(),
        write_only=True,
        required=False,
    )
    linked_questions_count = serializers.SerializerMethodField()

    class Meta:
        model = Assignment
        fields = [
            "id",
            "title",
            "description",
            "instructions",
            "course",
            "course_title",
            "module",
            "topic",
            "lesson",
            "topic_label",
            "difficulty",
            "total_marks",
            "number_of_questions",
            "duration_minutes",
            "start_date",
            "deadline",
            "maximum_attempts",
            "pass_mark",
            "publication_status",
            "auto_publish_unreviewed_ai",
            "is_ai_generated",
            "created_by",
            "question_ids",
            "linked_questions_count",
            "created_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "linked_questions_count"]

    def get_linked_questions_count(self, obj: Assignment) -> int:
        return obj.question_links.count()


class AssignmentStudentDetailSerializer(AssignmentSerializer):
    questions = serializers.SerializerMethodField()

    class Meta(AssignmentSerializer.Meta):
        fields = AssignmentSerializer.Meta.fields + ["questions"]

    @extend_schema_field(QuestionStudentSerializer(many=True))
    def get_questions(self, obj: Assignment):
        qs = [link.question for link in obj.question_links.select_related("question").order_by("order")]
        return QuestionStudentSerializer(qs, many=True).data


class AssignmentStaffDetailSerializer(AssignmentSerializer):
    questions = serializers.SerializerMethodField()

    class Meta(AssignmentSerializer.Meta):
        fields = AssignmentSerializer.Meta.fields + ["questions"]

    @extend_schema_field(QuestionFullSerializer(many=True))
    def get_questions(self, obj: Assignment):
        qs = [link.question for link in obj.question_links.select_related("question").order_by("order")]
        return QuestionFullSerializer(qs, many=True).data


class AttachQuestionsSerializer(serializers.Serializer):
    question_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=1,
    )
