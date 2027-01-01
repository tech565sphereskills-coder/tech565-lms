from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            "id",
            "title",
            "message",
            "notification_type",
            "is_read",
            "read_at",
            "action_url",
            "metadata",
            "created_at",
        )
        read_only_fields = fields


class AdminBroadcastNotificationSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    message = serializers.CharField()
    notification_type = serializers.ChoiceField(
        choices=Notification.NOTIFICATION_TYPE_CHOICES,
        default="system",
    )
    recipient_id = serializers.UUIDField(required=False, allow_null=True)
    role = serializers.ChoiceField(
        choices=[("student", "Student"), ("instructor", "Instructor"), ("admin", "Administrator")],
        required=False,
        allow_null=True,
    )
    course_id = serializers.UUIDField(required=False, allow_null=True)
    send_email = serializers.BooleanField(default=False)
