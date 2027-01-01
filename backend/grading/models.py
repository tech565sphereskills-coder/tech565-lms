from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel
from question_bank.models import Question
from submissions.models import AssignmentAttempt, Submission


class Grade(BaseUUIDModel):
    attempt = models.OneToOneField(
        AssignmentAttempt,
        on_delete=models.CASCADE,
        related_name="grade_record",
    )
    submission = models.OneToOneField(
        Submission,
        on_delete=models.CASCADE,
        related_name="grade_record",
    )
    total_marks = models.PositiveIntegerField(default=100)
    marks_obtained = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    passed = models.BooleanField(default=False)
    correct_count = models.PositiveIntegerField(default=0)
    incorrect_count = models.PositiveIntegerField(default=0)
    unanswered_count = models.PositiveIntegerField(default=0)
    requires_manual_review = models.BooleanField(default=False, db_index=True)
    review_released = models.BooleanField(default=False, db_index=True)
    graded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="graded_records",
    )
    graded_at = models.DateTimeField(null=True, blank=True)
    released_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="released_grade_records",
    )
    released_at = models.DateTimeField(null=True, blank=True)
    instructor_remarks = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Grade({self.marks_obtained}/{self.total_marks} — {'Released' if self.review_released else 'Held'})"


class QuestionGradeDetail(BaseUUIDModel):
    GRADING_METHOD_CHOICES = [
        ("exact_match", "Exact Match"),
        ("fill_gap", "Fill in Gap Match"),
        ("ai_assisted_rubric", "AI Assisted Rubric"),
        ("sandbox_test_cases", "Sandboxed Code Execution"),
        ("manual_override", "Instructor Manual Override"),
        ("pending_manual", "Pending Manual Review"),
        ("unanswered", "Unanswered"),
    ]

    grade = models.ForeignKey(
        Grade,
        on_delete=models.CASCADE,
        related_name="question_details",
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.PROTECT,
        related_name="grade_details",
    )
    student_answer_display = models.TextField(blank=True, default="")
    marks_available = models.PositiveIntegerField(default=10)
    marks_awarded = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    is_correct = models.BooleanField(null=True, blank=True)
    grading_method = models.CharField(
        max_length=32,
        choices=GRADING_METHOD_CHOICES,
        default="exact_match",
    )
    is_ai_suggested = models.BooleanField(default=False)
    feedback = models.TextField(blank=True, default="")
    topic_tested = models.CharField(max_length=180, blank=True, default="")
    suggested_revision_area = models.CharField(max_length=200, blank=True, default="")
    test_cases_passed = models.PositiveIntegerField(default=0)
    test_cases_failed = models.PositiveIntegerField(default=0)
    expected_output = models.TextField(blank=True, default="")
    actual_output = models.TextField(blank=True, default="")
    stderr_output = models.TextField(blank=True, default="")
    execution_status = models.CharField(max_length=48, blank=True, default="")

    class Meta:
        ordering = ["created_at"]
