from django.urls import path
from .views import (
    AdminExaminationListView,
    ExaminationDetailView,
    ExaminationListCreateView,
    ExaminationResultView,
    ExaminationReviewView,
    SaveExamAnswerView,
    StartExaminationView,
    SubmitExaminationView,
)

urlpatterns = [
    path("examinations/", ExaminationListCreateView.as_view(), name="examination_list"),
    path("examinations/<uuid:pk>/", ExaminationDetailView.as_view(), name="examination_detail"),
    path("examinations/<uuid:pk>/start/", StartExaminationView.as_view(), name="examination_start"),
    path(
        "examinations/attempts/<uuid:pk>/save-answer/",
        SaveExamAnswerView.as_view(),
        name="examination_save_answer",
    ),
    path(
        "examinations/attempts/<uuid:pk>/submit/",
        SubmitExaminationView.as_view(),
        name="examination_submit",
    ),
    path(
        "examinations/attempts/<uuid:pk>/result/",
        ExaminationResultView.as_view(),
        name="examination_result",
    ),
    path(
        "examinations/attempts/<uuid:pk>/review/",
        ExaminationReviewView.as_view(),
        name="examination_review",
    ),
    path("admin/examinations/", AdminExaminationListView.as_view(), name="admin_examinations"),
]
