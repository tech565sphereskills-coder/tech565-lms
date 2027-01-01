from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
from .models import Conversation, Message


class ParticipantSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    email = serializers.EmailField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    role = serializers.CharField()


class MessageSerializer(serializers.ModelSerializer):
    sender_email = serializers.EmailField(source="sender.email", read_only=True)
    sender_name = serializers.SerializerMethodField()
    sender_role = serializers.CharField(source="sender.role", read_only=True)

    class Meta:
        model = Message
        fields = (
            "id",
            "conversation",
            "sender",
            "sender_email",
            "sender_name",
            "sender_role",
            "body",
            "is_read",
            "created_at",
        )
        read_only_fields = fields

    @extend_schema_field(serializers.CharField())
    def get_sender_name(self, obj) -> str:
        return f"{obj.sender.first_name} {obj.sender.last_name}".strip()


class ConversationSerializer(serializers.ModelSerializer):
    participants = ParticipantSummarySerializer(many=True, read_only=True)
    course_title = serializers.CharField(source="course.title", read_only=True, default="")
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = (
            "id",
            "subject",
            "course",
            "course_title",
            "participants",
            "last_message_at",
            "last_message",
            "created_at",
        )
        read_only_fields = fields

    @extend_schema_field(MessageSerializer(allow_null=True))
    def get_last_message(self, obj):
        latest = obj.messages.select_related("sender").order_by("-created_at").first()
        return MessageSerializer(latest).data if latest else None


class ConversationDetailSerializer(ConversationSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConversationSerializer.Meta):
        fields = ConversationSerializer.Meta.fields + ("messages",)


class SendMessageSerializer(serializers.Serializer):
    recipient_id = serializers.UUIDField(required=False, allow_null=True)
    conversation_id = serializers.UUIDField(required=False, allow_null=True)
    course_id = serializers.UUIDField(required=False, allow_null=True)
    subject = serializers.CharField(max_length=220, required=False, allow_blank=True, default="")
    body = serializers.CharField()

    def validate(self, attrs):
        if not attrs.get("recipient_id") and not attrs.get("conversation_id"):
            raise serializers.ValidationError(
                "Either recipient_id or conversation_id must be provided."
            )
        if not (attrs.get("body") or "").strip():
            raise serializers.ValidationError({"body": "Message body cannot be empty."})
        return attrs
