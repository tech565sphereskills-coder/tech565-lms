from django.urls import path
from .views import (
    AdminAssignmentListView,
    AssignmentAttachQuestionsView,
    AssignmentDetailView,
    AssignmentListCreateView,
    AssignmentPublishView,
)

urlpatterns = [
    path("assignments/", AssignmentListCreateView.as_view(), name="assignment_list"),
    path("assignments/<uuid:pk>/", AssignmentDetailView.as_view(), name="assignment_detail"),
    path(
        "assignments/<uuid:pk>/attach-questions/",
        AssignmentAttachQuestionsView.as_view(),
        name="assignment_attach_questions",
    ),
    path(
        "assignments/<uuid:pk>/publish/",
        AssignmentPublishView.as_view(),
        name="assignment_publish",
    ),
    path("admin/assignments/", AdminAssignmentListView.as_view(), name="admin_assignments"),
]
