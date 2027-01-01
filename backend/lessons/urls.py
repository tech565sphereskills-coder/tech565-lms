from django.urls import path
from .views import (
    LessonCompleteView,
    LessonDetailView,
    LessonListCreateView,
    LessonToggleCompleteView,
)

urlpatterns = [
    path("lessons/", LessonListCreateView.as_view(), name="lesson_list"),
    path("lessons/<uuid:pk>/", LessonDetailView.as_view(), name="lesson_detail"),
    path("lessons/<uuid:pk>/complete/", LessonCompleteView.as_view(), name="lesson_complete"),
    path("lessons/<uuid:pk>/toggle/", LessonToggleCompleteView.as_view(), name="lesson_toggle"),
]
