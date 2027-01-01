from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from .models import Question, QuestionOption, QuestionTestCase


class QuestionOptionFullSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestionOption
        fields = ["id", "label", "is_correct", "order"]


class QuestionOptionStudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestionOption
        fields = ["id", "label", "order"]


class QuestionTestCaseFullSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestionTestCase
        fields = ["id", "name", "input_data", "expected_output", "is_hidden", "marks_weight"]


class QuestionTestCaseStudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestionTestCase
        fields = ["id", "name", "input_data", "expected_output"]


class QuestionFullSerializer(serializers.ModelSerializer):
    options = QuestionOptionFullSerializer(many=True, required=False)
    test_cases = QuestionTestCaseFullSerializer(many=True, required=False)
    course_title = serializers.CharField(source="course.title", read_only=True)

    class Meta:
        model = Question
        fields = [
            "id",
            "course",
            "course_title",
            "module",
            "topic",
            "topic_label",
            "created_by",
            "question_text",
            "question_type",
            "difficulty",
            "marks",
            "expected_answer",
            "accepted_answers",
            "explanation",
            "learning_objective",
            "grading_rubric",
            "code_snippet",
            "starter_code",
            "language",
            "expected_output",
            "is_ai_generated",
            "approval_status",
            "approved_by",
            "approved_at",
            "options",
            "test_cases",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "approved_by",
            "approved_at",
            "created_at",
        ]


class QuestionStudentSerializer(serializers.ModelSerializer):
    """Sanitized active assessment serializer: NEVER leaks answers, rubrics, or hidden tests."""

    options = QuestionOptionStudentSerializer(many=True, read_only=True)
    visible_test_cases = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = [
            "id",
            "question_text",
            "question_type",
            "difficulty",
            "marks",
            "topic_label",
            "learning_objective",
            "code_snippet",
            "starter_code",
            "language",
            "options",
            "visible_test_cases",
        ]

    @extend_schema_field(QuestionTestCaseStudentSerializer(many=True))
    def get_visible_test_cases(self, obj: Question):
        visible = obj.test_cases.filter(is_hidden=False)
        return QuestionTestCaseStudentSerializer(visible, many=True).data


class QuestionApproveSerializer(serializers.Serializer):
    question_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=1,
    )
    decision = serializers.ChoiceField(choices=["approved", "rejected"], default="approved")
