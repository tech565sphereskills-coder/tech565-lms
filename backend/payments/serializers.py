import io
import os
from PIL import Image
from rest_framework import serializers
from .models import CertificatePayment, PaymentReceipt, PaymentSettings

ALLOWED_RECEIPT_EXTENSIONS = {".jpg", ".jpeg", ".png", ".pdf"}
MAX_RECEIPT_BYTES = 10 * 1024 * 1024  # 10 MB


class PaymentSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentSettings
        fields = (
            "id",
            "certificate_fee",
            "bank_name",
            "account_number",
            "account_name",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "bank_name",
            "account_number",
            "account_name",
            "updated_at",
        )

    def validate_certificate_fee(self, value):
        if value < 0:
            raise serializers.ValidationError("Certificate fee cannot be negative.")
        return value


class PaymentReceiptSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentReceipt
        fields = ("id", "receipt_file", "original_filename", "uploaded_at")
        read_only_fields = fields


class CertificatePaymentSerializer(serializers.ModelSerializer):
    student_email = serializers.EmailField(source="student.email", read_only=True)
    certificate_identifier = serializers.CharField(
        source="certificate.certificate_id", read_only=True, default=""
    )
    course_title = serializers.SerializerMethodField()
    receipts = PaymentReceiptSerializer(many=True, read_only=True)

    class Meta:
        model = CertificatePayment
        fields = (
            "id",
            "student",
            "student_email",
            "certificate",
            "certificate_identifier",
            "course",
            "course_title",
            "enrollment",
            "purpose",
            "payment_gateway",
            "gateway_reference",
            "gateway_checkout_url",
            "amount",
            "bank_name",
            "account_number",
            "account_name",
            "transaction_reference",
            "status",
            "verified_by",
            "verified_at",
            "admin_remarks",
            "receipts",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_course_title(self, obj: CertificatePayment) -> str:
        if obj.certificate_id:
            return obj.certificate.course_title
        if obj.course_id:
            return obj.course.title
        return ""


class CreateCertificatePaymentSerializer(serializers.Serializer):
    course_id = serializers.UUIDField()
    transaction_reference = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )


class GatewayCheckoutSerializer(serializers.Serializer):
    gateway = serializers.ChoiceField(choices=["paystack", "flutterwave"])
    purpose = serializers.ChoiceField(
        choices=["certificate", "course"],
        default="certificate",
    )
    course_id = serializers.UUIDField()
    callback_url = serializers.URLField(required=False, allow_blank=True, default="")


class PaymentReceiptUploadSerializer(serializers.Serializer):
    receipt = serializers.FileField()
    transaction_reference = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )

    def validate_receipt(self, uploaded_file):
        if uploaded_file.size > MAX_RECEIPT_BYTES:
            raise serializers.ValidationError("Receipt file size must not exceed 10MB.")
        ext = os.path.splitext(uploaded_file.name or "")[1].lower()
        if ext not in ALLOWED_RECEIPT_EXTENSIONS:
            raise serializers.ValidationError(
                "Unsupported receipt format. Allowed: JPG, JPEG, PNG, PDF."
            )

        raw = uploaded_file.read()
        uploaded_file.seek(0)
        if not raw:
            raise serializers.ValidationError("Uploaded receipt file is empty.")

        if ext == ".pdf":
            if not raw.startswith(b"%PDF-"):
                raise serializers.ValidationError("Invalid or corrupted PDF receipt file.")
        else:
            try:
                img = Image.open(io.BytesIO(raw))
                img.verify()
            except Exception as exc:
                raise serializers.ValidationError(
                    "Invalid or corrupted image receipt file."
                ) from exc
        return uploaded_file


class AdminPaymentDecisionSerializer(serializers.Serializer):
    remarks = serializers.CharField(required=False, allow_blank=True, default="")
