from django.urls import path
from .views import (
    AssignmentAttemptsListView,
    SaveAnswerView,
    StartAssignmentAttemptView,
    SubmissionListView,
    SubmitAttemptView,
)

urlpatterns = [
    path(
        "assignments/<uuid:pk>/start/",
        StartAssignmentAttemptView.as_view(),
        name="assignment_start",
    ),
    path(
        "assignments/<uuid:pk>/attempts/",
        AssignmentAttemptsListView.as_view(),
        name="assignment_attempts",
    ),
    path(
        "assignments/attempts/<uuid:pk>/save-answer/",
        SaveAnswerView.as_view(),
        name="assignment_save_answer",
    ),
    path(
        "assignments/attempts/<uuid:pk>/submit/",
        SubmitAttemptView.as_view(),
        name="assignment_submit",
    ),
    path("submissions/", SubmissionListView.as_view(), name="submission_list"),
]
