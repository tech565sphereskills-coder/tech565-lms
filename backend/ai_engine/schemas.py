from rest_framework import serializers
from question_bank.models import Question


VALID_QUESTION_TYPES = [choice[0] for choice in Question.QUESTION_TYPE_CHOICES]
VALID_DIFFICULTIES = [choice[0] for choice in Question.DIFFICULTY_CHOICES]


class GeneratedOptionSchema(serializers.Serializer):
    label = serializers.CharField(max_length=500)
    is_correct = serializers.BooleanField(default=False)


class GeneratedTestCaseSchema(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    input_data = serializers.CharField(required=False, allow_blank=True, default="")
    expected_output = serializers.CharField()
    is_hidden = serializers.BooleanField(default=False)
    marks_weight = serializers.IntegerField(min_value=1, default=1)


class GeneratedQuestionSchema(serializers.Serializer):
    question_text = serializers.CharField(min_length=5)
    question_type = serializers.ChoiceField(choices=VALID_QUESTION_TYPES)
    difficulty = serializers.ChoiceField(choices=VALID_DIFFICULTIES)
    options = GeneratedOptionSchema(many=True, required=False, default=list)
    expected_answer = serializers.CharField(required=False, allow_blank=True, default="")
    accepted_answers = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list,
    )
    explanation = serializers.CharField(min_length=3)
    marks = serializers.IntegerField(min_value=1, max_value=100)
    related_topic = serializers.CharField(max_length=180, required=False, allow_blank=True, default="")
    learning_objective = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    expected_output = serializers.CharField(required=False, allow_blank=True, default="")
    grading_rubric = serializers.CharField(required=False, allow_blank=True, default="")
    code_snippet = serializers.CharField(required=False, allow_blank=True, default="")
    starter_code = serializers.CharField(required=False, allow_blank=True, default="")
    language = serializers.CharField(max_length=40, required=False, allow_blank=True, default="")
    test_cases = GeneratedTestCaseSchema(many=True, required=False, default=list)

    def validate(self, attrs):
        qtype = attrs["question_type"]
        options = attrs.get("options") or []
        test_cases = attrs.get("test_cases") or []

        if qtype in ("multiple_choice", "true_false"):
            if len(options) < 2:
                raise serializers.ValidationError(
                    {"options": f"{qtype} requires at least 2 answer options."}
                )
            if not any(opt.get("is_correct") for opt in options):
                raise serializers.ValidationError(
                    {"options": f"{qtype} requires at least 1 option marked is_correct=True."}
                )

        if qtype in ("practical_programming", "debugging") and len(test_cases) < 1:
            raise serializers.ValidationError(
                {"test_cases": f"{qtype} questions require at least 1 deterministic test case."}
            )
        return attrs


class GeneratedBatchSchema(serializers.Serializer):
    questions = GeneratedQuestionSchema(many=True, min_length=1)


class TheoryGradeSuggestionSchema(serializers.Serializer):
    suggested_marks = serializers.IntegerField(min_value=0)
    accuracy_score = serializers.IntegerField(min_value=0, max_value=10)
    understanding_score = serializers.IntegerField(min_value=0, max_value=10)
    relevance_score = serializers.IntegerField(min_value=0, max_value=10)
    completeness_score = serializers.IntegerField(min_value=0, max_value=10)
    explanation = serializers.CharField(min_length=3)
    improvement_areas = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list,
    )
