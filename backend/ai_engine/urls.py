from django.urls import path
from .views import (
    AIGenerationJobDetailView,
    AIGenerationJobListView,
    AITheoryGradeView,
    GenerateQuestionsView,
    RegenerateQuestionView,
)

urlpatterns = [
    path(
        "ai/generate-questions/",
        GenerateQuestionsView.as_view(),
        name="ai_generate_questions",
    ),
    path(
        "ai/generation-jobs/",
        AIGenerationJobListView.as_view(),
        name="ai_generation_jobs",
    ),
    path(
        "ai/generation-jobs/<uuid:pk>/",
        AIGenerationJobDetailView.as_view(),
        name="ai_generation_job_detail",
    ),
    path(
        "ai/questions/<uuid:pk>/regenerate/",
        RegenerateQuestionView.as_view(),
        name="ai_question_regenerate",
    ),
    path(
        "ai/grade-theory/",
        AITheoryGradeView.as_view(),
        name="ai_grade_theory",
    ),
]
