from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions
from rest_framework.views import APIView
from core.responses import api_response
from .models import Conversation, Message
from .serializers import (
    ConversationDetailSerializer,
    ConversationSerializer,
    MessageSerializer,
    SendMessageSerializer,
)
from .services import MessagingService


class MessageListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: MessageSerializer(many=True)}, tags=["Messaging"])
    def get(self, request):
        messages = Message.objects.filter(
            conversation__participants=request.user
        ).select_related("sender", "conversation").order_by("-created_at")[:50]
        return api_response(data=MessageSerializer(messages, many=True).data)

    @extend_schema(
        request=SendMessageSerializer,
        responses={201: MessageSerializer},
        tags=["Messaging"],
    )
    def post(self, request):
        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = MessagingService.send_message(
            sender=request.user,
            **serializer.validated_data,
        )
        return api_response(
            data=MessageSerializer(msg).data,
            message="Message sent.",
            status_code=201,
        )


class ConversationListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ConversationSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Conversation.objects.none()
        return (
            Conversation.objects.filter(participants=self.request.user)
            .select_related("course")
            .prefetch_related("participants", "messages__sender")
        )


class ConversationDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: ConversationDetailSerializer}, tags=["Messaging"])
    def get(self, request, pk):
        conv = get_object_or_404(Conversation, pk=pk)
        MessagingService.get_participant_conversation(request.user, conv)
        return api_response(data=ConversationDetailSerializer(conv).data)
