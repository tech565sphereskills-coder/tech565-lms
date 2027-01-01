from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions
from rest_framework.views import APIView
from core.permissions import IsAdministrator
from core.responses import api_response
from .models import Notification
from .serializers import (
    AdminBroadcastNotificationSerializer,
    NotificationSerializer,
)
from .services import NotificationService


class NotificationListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer
    filterset_fields = ["is_read", "notification_type"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Notification.objects.none()
        return Notification.objects.filter(recipient=self.request.user)


class NotificationMarkReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer

    @extend_schema(request=None, responses={200: NotificationSerializer}, tags=["Notifications"])
    def post(self, request, pk):
        notif = get_object_or_404(Notification, pk=pk)
        updated = NotificationService.mark_read(notif, request.user)
        return api_response(
            data=NotificationSerializer(updated).data,
            message="Notification marked as read.",
        )


class NotificationMarkAllReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer

    @extend_schema(request=None, responses={200: dict}, tags=["Notifications"])
    def post(self, request):
        count = NotificationService.mark_all_read(request.user)
        return api_response(
            data={"updated_count": count},
            message="All notifications marked as read.",
        )


class AdminBroadcastNotificationView(APIView):
    permission_classes = [IsAdministrator]
    serializer_class = AdminBroadcastNotificationSerializer

    @extend_schema(
        request=AdminBroadcastNotificationSerializer,
        responses={201: dict},
        tags=["Admin Notifications"],
    )
    def post(self, request):
        serializer = AdminBroadcastNotificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        count = NotificationService.broadcast(
            actor=request.user,
            request=request,
            **serializer.validated_data,
        )
        return api_response(
            data={"sent_count": count},
            message=f"Notification queued for {count} user(s).",
            status_code=201,
        )
