from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsOwnerOrAdmin
from core.responses import api_response
from courses.models import Course
from payments.models import CertificatePayment, PaymentSettings
from .models import Certificate
from .pdf_generator import build_certificate_assets
from .serializers import (
    CertificateEligibilitySerializer,
    CertificatePublicVerifySerializer,
    CertificateRevokeSerializer,
    CertificateSerializer,
)
from .services import CertificateService


class CertificateListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CertificateSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Certificate.objects.none()
        user = self.request.user
        if user.role == "admin" or user.is_superuser:
            return Certificate.objects.all()
        return Certificate.objects.filter(student=user)


class CertificateEligibilityCheckView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CertificateEligibilitySerializer

    def get(self, request):
        course_id = request.query_params.get("course")
        if not course_id:
            return api_response(
                success=False,
                message="Provide course query parameter (?course=<uuid>).",
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        course = get_object_or_404(Course, pk=course_id)
        eligible, reasons, _ = CertificateService.evaluate_student_eligibility(
            request.user, course
        )
        cert = None
        if eligible:
            cert = CertificateService.ensure_eligible_certificate(request.user, course)
        return api_response(
            data=CertificateEligibilitySerializer(
                {
                    "eligible": eligible,
                    "reasons": reasons,
                    "certificate": cert,
                }
            ).data
        )


class CertificatePreviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = CertificateSerializer

    def get(self, request, pk):
        cert = get_object_or_404(Certificate, pk=pk)
        self.check_object_permissions(request, cert)
        fee_cfg = PaymentSettings.get_settings()
        return api_response(
            data={
                "certificate": CertificateSerializer(cert).data,
                "payment_instructions": {
                    "bank_name": "Moniepoint",
                    "account_number": "8103273004",
                    "account_name": "TECH565SPHERESKILLS",
                    "certificate_fee": str(fee_cfg.certificate_fee),
                    "fee_configured": fee_cfg.certificate_fee > 0,
                },
            }
        )


class CertificateDownloadView(APIView):
    """Downloads personalized PDF ONLY after eligibility, payment approval, and PDF issuance."""

    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = CertificateSerializer

    def get(self, request, pk):
        cert = get_object_or_404(Certificate, pk=pk)
        self.check_object_permissions(request, cert)

        if cert.status == "revoked":
            raise PermissionDenied("This certificate has been revoked.")
        if cert.status != "issued":
            raise PermissionDenied(
                "Certificate download is locked until manual payment is verified and approved by an administrator."
            )
        has_approved_payment = CertificatePayment.objects.filter(
            certificate=cert, status="approved"
        ).exists()
        if not has_approved_payment:
            raise PermissionDenied("Verified administrator payment approval is required.")

        if not cert.pdf_file:
            build_certificate_assets(cert)

        return FileResponse(
            cert.pdf_file.open("rb"),
            as_attachment=True,
            filename=f"{cert.certificate_id}.pdf",
            content_type="application/pdf",
        )


class CertificatePublicVerifyView(APIView):
    """Public verification endpoint returning non-private verification metadata only."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CertificatePublicVerifySerializer

    def get(self, request, certificate_id: str):
        cert = Certificate.objects.filter(
            certificate_id__iexact=certificate_id.strip()
        ).first()
        if not cert or cert.status in ("eligible_unpaid", "pending_payment_verification"):
            return api_response(
                data=CertificatePublicVerifySerializer(
                    {
                        "valid": False,
                        "status": "invalid",
                        "certificate_id": certificate_id,
                        "student_name": "",
                        "course_title": "",
                        "completion_date": None,
                        "issuing_organization": "TECH565 SPHERE SKILLS",
                    }
                ).data
            )

        if cert.status == "revoked":
            return api_response(
                data=CertificatePublicVerifySerializer(
                    {
                        "valid": False,
                        "status": "revoked",
                        "certificate_id": cert.certificate_id,
                        "student_name": cert.student_name,
                        "course_title": cert.course_title,
                        "completion_date": cert.completion_date,
                        "issuing_organization": "TECH565 SPHERE SKILLS",
                    }
                ).data
            )

        return api_response(
            data=CertificatePublicVerifySerializer(
                {
                    "valid": True,
                    "status": "valid",
                    "certificate_id": cert.certificate_id,
                    "student_name": cert.student_name,
                    "course_title": cert.course_title,
                    "completion_date": cert.completion_date,
                    "issuing_organization": "TECH565 SPHERE SKILLS",
                }
            ).data
        )


class AdminCertificateListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = CertificateSerializer
    queryset = Certificate.objects.all()
    filterset_fields = ["status", "course"]


class AdminRevokeCertificateView(APIView):
    permission_classes = [IsAdministrator]
    serializer_class = CertificateRevokeSerializer

    def post(self, request, pk):
        cert = get_object_or_404(Certificate, pk=pk)
        ser = CertificateRevokeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        updated = CertificateService.revoke_certificate(
            cert, ser.validated_data["reason"], actor=request.user, request=request
        )
        return api_response(
            data=CertificateSerializer(updated).data,
            message="Certificate revoked.",
        )
