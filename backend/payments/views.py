from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsStudent
from core.responses import api_response
from .models import CertificatePayment, PaymentSettings
from .serializers import (
    AdminPaymentDecisionSerializer,
    CertificatePaymentSerializer,
    CreateCertificatePaymentSerializer,
    GatewayCheckoutSerializer,
    PaymentReceiptUploadSerializer,
    PaymentSettingsSerializer,
)
from .services import PaymentService


class CertificatePaymentCreateView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    @extend_schema(
        request=CreateCertificatePaymentSerializer,
        responses={201: CertificatePaymentSerializer},
        tags=["Payments"],
    )
    def post(self, request):
        serializer = CreateCertificatePaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment = PaymentService.create_certificate_payment(
            student=request.user,
            course_id=serializer.validated_data["course_id"],
            transaction_reference=serializer.validated_data.get(
                "transaction_reference", ""
            ),
            request=request,
        )
        return api_response(
            data=CertificatePaymentSerializer(payment).data,
            message="Certificate payment initialized. Transfer to TECH565SPHERESKILLS Moniepoint 8103273004 and upload receipt.",
            status_code=201,
        )


class CourseTuitionPaymentCreateView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    @extend_schema(
        request=CreateCertificatePaymentSerializer,
        responses={201: CertificatePaymentSerializer},
        tags=["Payments"],
    )
    def post(self, request):
        serializer = CreateCertificatePaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment = PaymentService.create_course_tuition_payment(
            student=request.user,
            course_id=serializer.validated_data["course_id"],
            transaction_reference=serializer.validated_data.get(
                "transaction_reference", ""
            ),
            request=request,
        )
        return api_response(
            data=CertificatePaymentSerializer(payment).data,
            message="Course tuition payment initialized. Transfer to TECH565SPHERESKILLS Moniepoint 8103273004 and upload receipt.",
            status_code=201,
        )


class PaymentReceiptUploadView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        request=PaymentReceiptUploadSerializer,
        responses={200: CertificatePaymentSerializer},
        tags=["Payments"],
    )
    def post(self, request, payment_id):
        payment = get_object_or_404(CertificatePayment, id=payment_id)
        serializer = PaymentReceiptUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = PaymentService.upload_receipt(
            payment=payment,
            student=request.user,
            receipt_file=serializer.validated_data["receipt"],
            transaction_reference=serializer.validated_data.get(
                "transaction_reference", ""
            ),
            request=request,
        )
        return api_response(
            data=CertificatePaymentSerializer(updated).data,
            message="Payment receipt uploaded and submitted for administrator review.",
        )


class PaymentStatusView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: CertificatePaymentSerializer}, tags=["Payments"])
    def get(self, request, payment_id):
        if request.user.role == "admin" or request.user.is_superuser:
            payment = get_object_or_404(CertificatePayment, id=payment_id)
        else:
            payment = get_object_or_404(
                CertificatePayment, id=payment_id, student=request.user
            )
        return api_response(data=CertificatePaymentSerializer(payment).data)


class StudentPaymentListView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    @extend_schema(responses={200: CertificatePaymentSerializer(many=True)}, tags=["Payments"])
    def get(self, request):
        payments = CertificatePayment.objects.filter(student=request.user).select_related(
            "certificate", "student"
        ).prefetch_related("receipts")
        return api_response(data=CertificatePaymentSerializer(payments, many=True).data)


class PaymentSettingsPublicView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: PaymentSettingsSerializer}, tags=["Payments"])
    def get(self, request):
        settings_obj = PaymentSettings.get_settings()
        return api_response(data=PaymentSettingsSerializer(settings_obj).data)


class AdminPaymentSettingsView(APIView):
    permission_classes = [IsAuthenticated, IsAdministrator]

    @extend_schema(responses={200: PaymentSettingsSerializer}, tags=["Admin Payments"])
    def get(self, request):
        settings_obj = PaymentSettings.get_settings()
        return api_response(data=PaymentSettingsSerializer(settings_obj).data)

    @extend_schema(
        request=PaymentSettingsSerializer,
        responses={200: PaymentSettingsSerializer},
        tags=["Admin Payments"],
    )
    def patch(self, request):
        settings_obj = PaymentSettings.get_settings()
        serializer = PaymentSettingsSerializer(
            settings_obj, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return api_response(
            data=serializer.data,
            message="Payment settings updated.",
        )


class AdminPaymentListView(APIView):
    permission_classes = [IsAuthenticated, IsAdministrator]

    @extend_schema(
        responses={200: CertificatePaymentSerializer(many=True)},
        tags=["Admin Payments"],
    )
    def get(self, request):
        qs = CertificatePayment.objects.select_related(
            "certificate", "student", "verified_by"
        ).prefetch_related("receipts")
        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return api_response(data=CertificatePaymentSerializer(qs, many=True).data)


class AdminApprovePaymentView(APIView):
    permission_classes = [IsAuthenticated, IsAdministrator]

    @extend_schema(
        request=AdminPaymentDecisionSerializer,
        responses={200: CertificatePaymentSerializer},
        tags=["Admin Payments"],
    )
    def post(self, request, payment_id):
        payment = get_object_or_404(CertificatePayment, id=payment_id)
        serializer = AdminPaymentDecisionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        approved = PaymentService.approve_payment(
            payment=payment,
            admin_user=request.user,
            remarks=serializer.validated_data.get("remarks", ""),
            request=request,
        )
        return api_response(
            data=CertificatePaymentSerializer(approved).data,
            message="Certificate payment approved and certificate issuance queued.",
        )


class AdminRejectPaymentView(APIView):
    permission_classes = [IsAuthenticated, IsAdministrator]

    @extend_schema(
        request=AdminPaymentDecisionSerializer,
        responses={200: CertificatePaymentSerializer},
        tags=["Admin Payments"],
    )
    def post(self, request, payment_id):
        payment = get_object_or_404(CertificatePayment, id=payment_id)
        serializer = AdminPaymentDecisionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        rejected = PaymentService.reject_payment(
            payment=payment,
            admin_user=request.user,
            remarks=serializer.validated_data.get("remarks", ""),
            request=request,
        )
        return api_response(
            data=CertificatePaymentSerializer(rejected).data,
            message="Certificate payment rejected.",
        )


class GatewayCheckoutInitializeView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]
    serializer_class = GatewayCheckoutSerializer

    @extend_schema(
        request=GatewayCheckoutSerializer,
        responses={201: CertificatePaymentSerializer},
        tags=["Payments"],
    )
    def post(self, request):
        serializer = GatewayCheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment = PaymentService.initialize_gateway_checkout(
            student=request.user,
            request=request,
            **serializer.validated_data,
        )
        return api_response(
            data=CertificatePaymentSerializer(payment).data,
            message="Payment gateway checkout initialized.",
            status_code=201,
        )


class PaystackWebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(request=dict, responses={200: dict}, tags=["Payment Webhooks"])
    def post(self, request):
        result = PaymentService.process_gateway_webhook(
            gateway="paystack",
            raw_body=request.body,
            headers=dict(request.headers),
            payload=request.data if isinstance(request.data, dict) else {},
            request=request,
        )
        return api_response(data=result)


class FlutterwaveWebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(request=dict, responses={200: dict}, tags=["Payment Webhooks"])
    def post(self, request):
        result = PaymentService.process_gateway_webhook(
            gateway="flutterwave",
            raw_body=request.body,
            headers=dict(request.headers),
            payload=request.data if isinstance(request.data, dict) else {},
            request=request,
        )
        return api_response(data=result)
