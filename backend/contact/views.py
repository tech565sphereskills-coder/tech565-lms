from django.contrib.auth import get_user_model
from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions
from rest_framework.views import APIView
from accounts.tasks import send_transactional_email_task
from audit_logs.services import AuditService
from core.permissions import IsAdministrator
from core.responses import api_response
from .models import ContactInquiry
from .serializers import ContactInquiryCreateSerializer, ContactInquirySerializer

User = get_user_model()


class PublicContactCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=ContactInquiryCreateSerializer,
        responses={201: ContactInquirySerializer},
        tags=["Contact"],
    )
    def post(self, request):
        serializer = ContactInquiryCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry = serializer.save()

        admin_emails = list(
            User.objects.filter(role="admin", is_active=True).values_list(
                "email", flat=True
            )
        )
        if admin_emails:
            subject = f"[TECH565 Contact] {inquiry.subject}"
            body = (
                f"From: {inquiry.full_name} <{inquiry.email}> ({inquiry.phone_number})\n\n"
                f"{inquiry.message}"
            )
            transaction.on_commit(
                lambda: [
                    send_transactional_email_task.delay(subject, body, email)
                    for email in admin_emails
                ]
            )

        return api_response(
            data=ContactInquirySerializer(inquiry).data,
            message="Thank you for contacting TECH565 SPHERE SKILLS. Your message has been received.",
            status_code=201,
        )


class AdminContactListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = ContactInquirySerializer
    queryset = ContactInquiry.objects.all()
    filterset_fields = ["status"]


class AdminContactDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = ContactInquirySerializer
    queryset = ContactInquiry.objects.all()

    def perform_update(self, serializer):
        inquiry = serializer.save()
        AuditService.log(
            action="CONTACT_INQUIRY_UPDATED",
            actor=self.request.user,
            target_type="ContactInquiry",
            target_id=str(inquiry.id),
            request=self.request,
            metadata={"status": inquiry.status},
        )
