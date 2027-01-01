from django.urls import path
from .views import (
    AttemptResultView,
    AttemptReviewView,
    GradeSubmissionView,
    OverrideQuestionGradeView,
    ReleaseGradeReviewView,
)

urlpatterns = [
    path(
        "assignments/attempts/<uuid:pk>/result/",
        AttemptResultView.as_view(),
        name="attempt_result",
    ),
    path(
        "assignments/attempts/<uuid:pk>/review/",
        AttemptReviewView.as_view(),
        name="attempt_review",
    ),
    path(
        "submissions/<uuid:pk>/grade/",
        GradeSubmissionView.as_view(),
        name="submission_grade",
    ),
    path(
        "grading/grades/<uuid:pk>/override/",
        OverrideQuestionGradeView.as_view(),
        name="grade_override",
    ),
    path(
        "grading/grades/<uuid:pk>/release/",
        ReleaseGradeReviewView.as_view(),
        name="grade_release",
    ),
]
