from django.urls import path
from .views import QuestionApproveView, QuestionDetailView, QuestionListCreateView

urlpatterns = [
    path("questions/", QuestionListCreateView.as_view(), name="question_bank_list"),
    path("questions/approve/", QuestionApproveView.as_view(), name="question_bank_approve"),
    path("questions/<uuid:pk>/", QuestionDetailView.as_view(), name="question_bank_detail"),
]
