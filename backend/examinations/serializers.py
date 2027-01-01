from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from question_bank.models import Question
from question_bank.serializers import QuestionStudentSerializer
from .models import Examination, ExaminationAttempt, ExaminationResult
from .services import ExaminationService


class ExaminationSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="course.title", read_only=True)
    eligible = serializers.SerializerMethodField()
    eligibility_reasons = serializers.SerializerMethodField()

    class Meta:
        model = Examination
        fields = [
            "id",
            "course",
            "course_title",
            "title",
            "description",
            "instructions",
            "total_questions",
            "duration_minutes",
            "pass_mark_percentage",
            "marks_per_question",
            "attempt_limit",
            "min_lesson_completion_percentage",
            "require_published_assignments_passed",
            "question_type_distribution",
            "publication_status",
            "eligible",
            "eligibility_reasons",
            "created_by",
            "created_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "eligible", "eligibility_reasons"]

    def _get_eligibility(self, obj: Examination):
        cache = getattr(self, "_elig_cache", None)
        if cache is None:
            cache = {}
            self._elig_cache = cache
        if obj.id in cache:
            return cache[obj.id]
        req = self.context.get("request")
        user = getattr(req, "user", None)
        if not user or not user.is_authenticated or user.role != "student":
            res = (True, [])
        else:
            res = ExaminationService.check_eligibility(user, obj)
        cache[obj.id] = res
        return res

    @extend_schema_field(serializers.BooleanField())
    def get_eligible(self, obj: Examination) -> bool:
        return self._get_eligibility(obj)[0]

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_eligibility_reasons(self, obj: Examination) -> list[str]:
        return self._get_eligibility(obj)[1]


class ExaminationAttemptSerializer(serializers.ModelSerializer):
    remaining_seconds = serializers.SerializerMethodField()
    questions = serializers.SerializerMethodField()

    class Meta:
        model = ExaminationAttempt
        fields = [
            "id",
            "examination",
            "attempt_number",
            "started_at",
            "expires_at",
            "submitted_at",
            "remaining_seconds",
            "status",
            "is_auto_submitted",
            "saved_answers",
            "questions",
        ]
        read_only_fields = fields

    def get_remaining_seconds(self, obj: ExaminationAttempt) -> int:
        if obj.status != "in_progress":
            return 0
        delta = (obj.expires_at - timezone.now()).total_seconds()
        return max(0, int(delta))

    @extend_schema_field(QuestionStudentSerializer(many=True))
    def get_questions(self, obj: ExaminationAttempt):
        q_ids = obj.selected_question_ids or []
        q_map = {
            str(q.id): q
            for q in Question.objects.filter(id__in=q_ids).prefetch_related("options", "test_cases")
        }
        ordered = [q_map[str(qid)] for qid in q_ids if str(qid) in q_map]
        return QuestionStudentSerializer(ordered, many=True).data


class SaveExamAnswerRequestSerializer(serializers.Serializer):
    question = serializers.UUIDField()
    selected_option_id = serializers.UUIDField(required=False, allow_null=True)
    answer_text = serializers.CharField(required=False, allow_blank=True, default="")
    code_submission = serializers.CharField(required=False, allow_blank=True, default="")


class ExaminationResultSummarySerializer(serializers.ModelSerializer):
    examination_title = serializers.CharField(source="examination.title", read_only=True)
    course_title = serializers.CharField(source="examination.course.title", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)

    class Meta:
        model = ExaminationResult
        fields = [
            "id",
            "attempt",
            "student",
            "student_email",
            "examination",
            "examination_title",
            "course_title",
            "total_questions",
            "correct_answers",
            "incorrect_answers",
            "unanswered_questions",
            "marks_obtained",
            "total_marks",
            "percentage",
            "passed",
            "topic_performance",
            "revision_recommendations",
            "review_released",
            "created_at",
        ]
        read_only_fields = fields


class ExaminationReviewSerializer(ExaminationResultSummarySerializer):
    class Meta(ExaminationResultSummarySerializer.Meta):
        fields = ExaminationResultSummarySerializer.Meta.fields + ["question_explanations"]
