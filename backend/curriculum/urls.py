from django.urls import path
from .views import (
    ModuleDetailView,
    ModuleListCreateView,
    TopicDetailView,
    TopicListCreateView,
)

urlpatterns = [
    path("curriculum/modules/", ModuleListCreateView.as_view(), name="curriculum_modules"),
    path(
        "curriculum/modules/<uuid:pk>/",
        ModuleDetailView.as_view(),
        name="curriculum_module_detail",
    ),
    path("curriculum/topics/", TopicListCreateView.as_view(), name="curriculum_topics"),
    path(
        "curriculum/topics/<uuid:pk>/",
        TopicDetailView.as_view(),
        name="curriculum_topic_detail",
    ),
]
