from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from .models import Grade, QuestionGradeDetail


class AttemptResultSummarySerializer(serializers.ModelSerializer):
    attempt_id = serializers.UUIDField(source="attempt.id", read_only=True)
    assignment_id = serializers.UUIDField(source="attempt.assignment_id", read_only=True)
    assignment_title = serializers.CharField(source="attempt.assignment.title", read_only=True)
    attempt_status = serializers.CharField(source="attempt.status", read_only=True)
    is_auto_submitted = serializers.BooleanField(
        source="attempt.is_auto_submitted", read_only=True
    )

    class Meta:
        model = Grade
        fields = [
            "id",
            "attempt_id",
            "assignment_id",
            "assignment_title",
            "attempt_status",
            "is_auto_submitted",
            "total_marks",
            "marks_obtained",
            "percentage",
            "passed",
            "correct_count",
            "incorrect_count",
            "unanswered_count",
            "requires_manual_review",
            "review_released",
            "instructor_remarks",
            "graded_at",
            "released_at",
        ]
        read_only_fields = fields


class QuestionReviewDetailSerializer(serializers.ModelSerializer):
    question_id = serializers.UUIDField(source="question.id", read_only=True)
    question_text = serializers.CharField(source="question.question_text", read_only=True)
    question_type = serializers.CharField(source="question.question_type", read_only=True)
    expected_answer = serializers.SerializerMethodField()
    explanation = serializers.CharField(source="question.explanation", read_only=True)

    class Meta:
        model = QuestionGradeDetail
        fields = [
            "id",
            "question_id",
            "question_text",
            "question_type",
            "student_answer_display",
            "expected_answer",
            "marks_awarded",
            "marks_available",
            "is_correct",
            "grading_method",
            "is_ai_suggested",
            "explanation",
            "feedback",
            "topic_tested",
            "suggested_revision_area",
            "test_cases_passed",
            "test_cases_failed",
            "expected_output",
            "actual_output",
            "stderr_output",
            "execution_status",
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.CharField())
    def get_expected_answer(self, obj: QuestionGradeDetail) -> str:
        q = obj.question
        if q.question_type in ("multiple_choice", "true_false"):
            correct_opt = q.options.filter(is_correct=True).first()
            if correct_opt:
                return correct_opt.label
        return q.expected_answer


class AttemptReviewSerializer(AttemptResultSummarySerializer):
    questions = QuestionReviewDetailSerializer(
        source="question_details", many=True, read_only=True
    )

    class Meta(AttemptResultSummarySerializer.Meta):
        fields = AttemptResultSummarySerializer.Meta.fields + ["questions"]


class GradeSubmissionRequestSerializer(serializers.Serializer):
    release_review = serializers.BooleanField(required=False, default=True)
    remarks = serializers.CharField(required=False, allow_blank=True, default="")


class OverrideQuestionGradeSerializer(serializers.Serializer):
    question = serializers.UUIDField()
    marks = serializers.DecimalField(max_digits=7, decimal_places=2, min_value=0)
    reason = serializers.CharField(min_length=3)
    feedback = serializers.CharField(required=False, allow_blank=True, default="")
    release_after = serializers.BooleanField(required=False, default=True)


class ReleaseGradeReviewSerializer(serializers.Serializer):
    remarks = serializers.CharField(required=False, allow_blank=True, default="")
