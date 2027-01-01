from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from courses.models import Course
from curriculum.models import Module, Topic
from lessons.models import Lesson
from question_bank.models import Question


class Assignment(BaseUUIDModel):
    DIFFICULTY_CHOICES = [
        ("Beginner", "Beginner"),
        ("Intermediate", "Intermediate"),
        ("Advanced", "Advanced"),
    ]
    PUBLICATION_STATUS_CHOICES = [
        ("draft", "Draft"),
        ("published", "Published"),
        ("archived", "Archived"),
    ]

    title = models.CharField(max_length=220)
    description = models.TextField(blank=True, default="")
    instructions = models.JSONField(default=list)
    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    module = models.ForeignKey(
        Module,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignments",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignments",
    )
    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignments",
    )
    topic_label = models.CharField(max_length=180, blank=True, default="")
    difficulty = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default="Beginner",
        db_index=True,
    )
    total_marks = models.PositiveIntegerField(default=100)
    number_of_questions = models.PositiveIntegerField(default=5)
    duration_minutes = models.PositiveIntegerField(default=30)
    start_date = models.DateTimeField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    maximum_attempts = models.PositiveIntegerField(default=1)
    pass_mark = models.PositiveIntegerField(default=50)
    publication_status = models.CharField(
        max_length=20,
        choices=PUBLICATION_STATUS_CHOICES,
        default="draft",
        db_index=True,
    )
    auto_publish_unreviewed_ai = models.BooleanField(default=False)
    is_ai_generated = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_assignments",
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["course", "publication_status"])]

    def __str__(self) -> str:
        return self.title


class AssignmentQuestionLink(BaseUUIDModel):
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        related_name="question_links",
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.PROTECT,
        related_name="assignment_links",
    )
    order = models.PositiveIntegerField(default=1)
    marks_override = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        unique_together = ("assignment", "question")
        ordering = ["order", "created_at"]

    def __str__(self) -> str:
        return f"{self.assignment.title} -> Q({self.question_id})"
