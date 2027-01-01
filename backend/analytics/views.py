from drf_spectacular.utils import extend_schema
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsInstructorOrAdmin
from core.responses import api_response
from .selectors import AnalyticsSelector
from .serializers import (
    AdminDashboardResponseSerializer,
    AnalyticsOverviewResponseSerializer,
)


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdministrator]

    @extend_schema(responses={200: AnalyticsOverviewResponseSerializer}, tags=["Admin Analytics"])
    def get(self, request):
        data = AnalyticsSelector.get_platform_overview(
            course_id=request.query_params.get("course_id"),
            instructor_id=request.query_params.get("instructor_id"),
            start_date=request.query_params.get("start_date"),
            end_date=request.query_params.get("end_date"),
        )
        return api_response(data=data)


class AdminDashboardView(APIView):
    permission_classes = [IsAdministrator]

    @extend_schema(responses={200: AdminDashboardResponseSerializer}, tags=["Admin Dashboard"])
    def get(self, request):
        return api_response(data=AnalyticsSelector.get_admin_dashboard())


class InstructorAnalyticsView(APIView):
    permission_classes = [IsInstructorOrAdmin]

    @extend_schema(responses={200: AnalyticsOverviewResponseSerializer}, tags=["Instructor Analytics"])
    def get(self, request):
        instructor_id = (
            request.query_params.get("instructor_id")
            if (request.user.role == "admin" or request.user.is_superuser)
            else str(request.user.id)
        )
        data = AnalyticsSelector.get_platform_overview(
            course_id=request.query_params.get("course_id"),
            instructor_id=instructor_id,
            start_date=request.query_params.get("start_date"),
            end_date=request.query_params.get("end_date"),
        )
        return api_response(data=data)
