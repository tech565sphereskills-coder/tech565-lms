from django.urls import path
from .views import (
    ConversationDetailView,
    ConversationListView,
    MessageListCreateView,
)

urlpatterns = [
    path("messages/", MessageListCreateView.as_view(), name="message-list-create"),
    path("messages/conversations/", ConversationListView.as_view(), name="conversation-list"),
    path("messages/conversations/<uuid:pk>/", ConversationDetailView.as_view(), name="conversation-detail"),
]
