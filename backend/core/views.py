from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from audit_logs.services import AuditService
from core.permissions import IsAdministrator
from core.responses import api_response
from .models import SiteSettings
from .serializers import SiteSettingsSerializer


class PublicSiteSettingsView(APIView):
    permission_classes = [AllowAny]
    serializer_class = SiteSettingsSerializer

    @extend_schema(responses={200: SiteSettingsSerializer}, tags=["Site Settings"])
    def get(self, request):
        settings_obj = SiteSettings.get_settings()
        return api_response(data=SiteSettingsSerializer(settings_obj).data)


class AdminSiteSettingsView(APIView):
    permission_classes = [IsAdministrator]
    serializer_class = SiteSettingsSerializer

    @extend_schema(responses={200: SiteSettingsSerializer}, tags=["Admin Site Settings"])
    def get(self, request):
        settings_obj = SiteSettings.get_settings()
        return api_response(data=SiteSettingsSerializer(settings_obj).data)

    @extend_schema(
        request=SiteSettingsSerializer,
        responses={200: SiteSettingsSerializer},
        tags=["Admin Site Settings"],
    )
    def patch(self, request):
        settings_obj = SiteSettings.get_settings()
        serializer = SiteSettingsSerializer(
            settings_obj, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        AuditService.log(
            action="SITE_SETTINGS_UPDATED",
            actor=request.user,
            target_type="SiteSettings",
            target_id=str(updated.id),
            request=request,
            metadata={"updated_fields": list(serializer.validated_data.keys())},
        )
        return api_response(
            data=SiteSettingsSerializer(updated).data,
            message="Website & system settings updated.",
        )
