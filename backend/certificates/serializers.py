from rest_framework import serializers
from .models import Certificate, CertificateEligibilityRule


class CertificateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certificate
        fields = [
            "id",
            "certificate_id",
            "student",
            "course",
            "enrollment",
            "student_name",
            "course_title",
            "training_topics",
            "completion_date",
            "issuer_signatory",
            "issuer_role",
            "status",
            "email_sent_status",
            "email_sent_at",
            "created_at",
        ]
        read_only_fields = fields


class CertificatePublicVerifySerializer(serializers.Serializer):
    valid = serializers.BooleanField()
    status = serializers.ChoiceField(choices=["valid", "revoked", "invalid"])
    certificate_id = serializers.CharField(allow_blank=True)
    student_name = serializers.CharField(allow_blank=True)
    course_title = serializers.CharField(allow_blank=True)
    completion_date = serializers.DateField(allow_null=True)
    issuing_organization = serializers.CharField()


class CertificateEligibilitySerializer(serializers.Serializer):
    eligible = serializers.BooleanField()
    reasons = serializers.ListField(child=serializers.CharField())
    certificate = CertificateSerializer(allow_null=True)


class CertificateRevokeSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=3)


class CertificateEligibilityRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = CertificateEligibilityRule
        fields = [
            "id",
            "course",
            "min_lesson_completion_percentage",
            "require_assignments_passed",
            "require_final_exam_passed",
        ]
