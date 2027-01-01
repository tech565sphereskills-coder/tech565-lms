from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course
from curriculum.models import Module, Topic


class Question(BaseUUIDModel):
    QUESTION_TYPE_CHOICES = [
        ("multiple_choice", "Multiple Choice"),
        ("true_false", "True / False"),
        ("fill_in_gap", "Fill in the Gap"),
        ("short_theory", "Short Theory"),
        ("long_theory", "Long Theory"),
        ("practical_programming", "Practical Programming"),
        ("debugging", "Debugging"),
        ("code_output", "Code Output Prediction"),
        ("code_analysis", "Code Analysis"),
    ]
    DIFFICULTY_CHOICES = [
        ("Beginner", "Beginner"),
        ("Intermediate", "Intermediate"),
        ("Advanced", "Advanced"),
    ]
    APPROVAL_STATUS_CHOICES = [
        ("pending", "Pending Approval"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="questions",
    )
    module = models.ForeignKey(
        Module,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="questions",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="questions",
    )
    topic_label = models.CharField(max_length=180, blank=True, default="")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_questions",
    )
    question_text = models.TextField()
    question_type = models.CharField(
        max_length=32,
        choices=QUESTION_TYPE_CHOICES,
        default="multiple_choice",
        db_index=True,
    )
    difficulty = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default="Beginner",
        db_index=True,
    )
    marks = models.PositiveIntegerField(default=10)
    expected_answer = models.TextField(blank=True, default="")
    accepted_answers = models.JSONField(default=list)
    explanation = models.TextField(blank=True, default="")
    learning_objective = models.CharField(max_length=255, blank=True, default="")
    grading_rubric = models.TextField(blank=True, default="")
    code_snippet = models.TextField(blank=True, default="")
    starter_code = models.TextField(blank=True, default="")
    language = models.CharField(max_length=40, blank=True, default="")
    expected_output = models.TextField(blank=True, default="")
    is_ai_generated = models.BooleanField(default=False, db_index=True)
    approval_status = models.CharField(
        max_length=20,
        choices=APPROVAL_STATUS_CHOICES,
        default="approved",
        db_index=True,
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_questions",
    )
    approved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["course", "question_type", "difficulty"]),
            models.Index(fields=["approval_status", "is_ai_generated"]),
        ]

    def __str__(self) -> str:
        return f"[{self.question_type}] {self.question_text[:60]}"


class QuestionOption(BaseUUIDModel):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="options",
    )
    label = models.CharField(max_length=500)
    is_correct = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self) -> str:
        return f"{self.label[:40]} ({'correct' if self.is_correct else 'distractor'})"


class QuestionTestCase(BaseUUIDModel):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="test_cases",
    )
    name = models.CharField(max_length=120)
    input_data = models.TextField(blank=True, default="")
    expected_output = models.TextField()
    is_hidden = models.BooleanField(default=False)
    marks_weight = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["is_hidden", "created_at"]

    def __str__(self) -> str:
        return f"TC:{self.name}"
