from rest_framework import serializers
from question_bank.models import Question
from .models import AIGenerationJob
from .schemas import VALID_DIFFICULTIES, VALID_QUESTION_TYPES


class AIGenerateQuestionsRequestSerializer(serializers.Serializer):
    course = serializers.UUIDField()
    module = serializers.UUIDField(required=False, allow_null=True)
    topic = serializers.UUIDField(required=False, allow_null=True)
    topic_prompt = serializers.CharField(max_length=255)
    difficulty = serializers.ChoiceField(choices=VALID_DIFFICULTIES, default="Beginner")
    question_types = serializers.ListField(
        child=serializers.ChoiceField(choices=VALID_QUESTION_TYPES),
        min_length=1,
        default=["multiple_choice", "short_theory"],
    )
    number_of_questions = serializers.IntegerField(min_value=1, max_value=30, default=5)
    total_marks = serializers.IntegerField(min_value=5, max_value=500, default=100)


class AIGenerationJobSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="course.title", read_only=True)

    class Meta:
        model = AIGenerationJob
        fields = [
            "id",
            "requested_by",
            "course",
            "course_title",
            "module",
            "topic",
            "topic_prompt",
            "difficulty",
            "question_types",
            "number_of_questions",
            "total_marks",
            "model_name",
            "status",
            "celery_task_id",
            "error_message",
            "generated_question_ids",
            "completed_at",
            "created_at",
        ]
        read_only_fields = fields


class AITheoryGradeRequestSerializer(serializers.Serializer):
    question = serializers.UUIDField()
    student_answer = serializers.CharField(min_length=1)


class AITheoryGradeResponseSerializer(serializers.Serializer):
    suggested_marks = serializers.IntegerField()
    max_marks = serializers.IntegerField()
    accuracy_score = serializers.IntegerField()
    understanding_score = serializers.IntegerField()
    relevance_score = serializers.IntegerField()
    completeness_score = serializers.IntegerField()
    explanation = serializers.CharField()
    improvement_areas = serializers.ListField(child=serializers.CharField())
    is_ai_suggestion = serializers.BooleanField()
    requires_instructor_review = serializers.BooleanField()
