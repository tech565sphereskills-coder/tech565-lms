from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from accounts.views import (
    AdminUserActivationView,
    AdminUserDetailView,
    AdminUserListCreateView,
)
from core.permissions import IsAdministrator

_DOCS_PERMISSIONS = [] if settings.DEBUG else [IsAdministrator]
_ADMIN_URL = getattr(settings, "DJANGO_ADMIN_URL", "admin/").lstrip("/")

urlpatterns = [
    path(_ADMIN_URL, admin.site.urls),
    # OpenAPI / Swagger Documentation (admin-only in production)
    path(
        "api/v1/schema/",
        SpectacularAPIView.as_view(permission_classes=_DOCS_PERMISSIONS),
        name="api_schema",
    ),
    path(
        "api/v1/docs/",
        SpectacularSwaggerView.as_view(
            url_name="api_schema", permission_classes=_DOCS_PERMISSIONS
        ),
        name="swagger_ui",
    ),
    path(
        "api/v1/redoc/",
        SpectacularRedocView.as_view(
            url_name="api_schema", permission_classes=_DOCS_PERMISSIONS
        ),
        name="redoc_ui",
    ),
    # Phase 1 Modular API Endpoints
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/", include("students.urls")),
    path("api/v1/", include("instructors.urls")),
    path("api/v1/", include("categories.urls")),
    path("api/v1/", include("courses.urls")),
    path("api/v1/", include("curriculum.urls")),
    path("api/v1/", include("lessons.urls")),
    path("api/v1/", include("learning_materials.urls")),
    path("api/v1/", include("enrollments.urls")),
    path("api/v1/", include("question_bank.urls")),
    path("api/v1/", include("assignments.urls")),
    path("api/v1/", include("ai_engine.urls")),
    path("api/v1/", include("submissions.urls")),
    path("api/v1/", include("grading.urls")),
    path("api/v1/", include("examinations.urls")),
    path("api/v1/", include("certificates.urls")),
    path("api/v1/", include("payments.urls")),
    path("api/v1/", include("notifications.urls")),
    path("api/v1/", include("messaging.urls")),
    path("api/v1/", include("analytics.urls")),
    path("api/v1/", include("contact.urls")),
    path("api/v1/", include("core.urls")),
    path("api/v1/", include("audit_logs.urls")),
    path("api/v1/admin/users/", AdminUserListCreateView.as_view(), name="admin_users"),
    path(
        "api/v1/admin/users/<uuid:pk>/",
        AdminUserDetailView.as_view(),
        name="admin_user_detail",
    ),
    path(
        "api/v1/admin/users/<uuid:pk>/activate/",
        AdminUserActivationView.as_view(activate_state=True),
        name="admin_user_activate",
    ),
    path(
        "api/v1/admin/users/<uuid:pk>/deactivate/",
        AdminUserActivationView.as_view(activate_state=False),
        name="admin_user_deactivate",
    ),
]
