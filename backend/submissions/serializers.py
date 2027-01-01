from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from question_bank.models import Question
from question_bank.serializers import QuestionStudentSerializer
from .models import AssignmentAttempt, StudentAnswer, Submission


class StudentAnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentAnswer
        fields = [
            "id",
            "question",
            "selected_option_id",
            "answer_text",
            "code_submission",
            "last_saved_at",
        ]
        read_only_fields = ["id", "last_saved_at"]


class SaveAnswerRequestSerializer(serializers.Serializer):
    question = serializers.UUIDField()
    selected_option_id = serializers.UUIDField(required=False, allow_null=True)
    answer_text = serializers.CharField(required=False, allow_blank=True, default="")
    code_submission = serializers.CharField(required=False, allow_blank=True, default="")


class SubmitAttemptRequestSerializer(serializers.Serializer):
    idempotency_key = serializers.CharField(required=False, allow_blank=True, default="")


class AssignmentAttemptSerializer(serializers.ModelSerializer):
    remaining_seconds = serializers.SerializerMethodField()
    saved_answers = StudentAnswerSerializer(source="answers", many=True, read_only=True)
    questions = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentAttempt
        fields = [
            "id",
            "attempt_number",
            "assignment",
            "started_at",
            "expires_at",
            "submitted_at",
            "remaining_seconds",
            "status",
            "is_auto_submitted",
            "total_marks",
            "questions",
            "saved_answers",
        ]
        read_only_fields = fields

    def get_remaining_seconds(self, obj: AssignmentAttempt) -> int:
        if obj.status != "in_progress":
            return 0
        delta = (obj.expires_at - timezone.now()).total_seconds()
        return max(0, int(delta))

    @extend_schema_field(QuestionStudentSerializer(many=True))
    def get_questions(self, obj: AssignmentAttempt):
        q_ids = obj.selected_question_ids or []
        q_map = {
            str(q.id): q
            for q in Question.objects.filter(id__in=q_ids).prefetch_related("options", "test_cases")
        }
        ordered = [q_map[str(qid)] for qid in q_ids if str(qid) in q_map]
        return QuestionStudentSerializer(ordered, many=True).data


class SubmissionSerializer(serializers.ModelSerializer):
    assignment_title = serializers.CharField(source="assignment.title", read_only=True)
    course_title = serializers.CharField(source="assignment.course.title", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)
    attempt_number = serializers.IntegerField(source="attempt.attempt_number", read_only=True)
    score = serializers.DecimalField(
        source="attempt.score",
        max_digits=7,
        decimal_places=2,
        read_only=True,
    )
    total_marks = serializers.IntegerField(source="attempt.total_marks", read_only=True)
    percentage = serializers.DecimalField(
        source="attempt.percentage",
        max_digits=5,
        decimal_places=2,
        read_only=True,
    )
    passed = serializers.BooleanField(source="attempt.passed", read_only=True)

    class Meta:
        model = Submission
        fields = [
            "id",
            "attempt",
            "attempt_number",
            "student",
            "student_email",
            "assignment",
            "assignment_title",
            "course_title",
            "submitted_at",
            "submission_type",
            "status",
            "score",
            "total_marks",
            "percentage",
            "passed",
        ]
        read_only_fields = fields
