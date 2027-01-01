from rest_framework import serializers
from .models import ContactInquiry


class ContactInquiryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactInquiry
        fields = ("full_name", "email", "phone_number", "subject", "message")


class ContactInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactInquiry
        fields = (
            "id",
            "full_name",
            "email",
            "phone_number",
            "subject",
            "message",
            "status",
            "admin_notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "full_name",
            "email",
            "phone_number",
            "subject",
            "message",
            "created_at",
            "updated_at",
        )
