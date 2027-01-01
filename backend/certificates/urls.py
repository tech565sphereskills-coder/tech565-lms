from django.urls import path
from .views import (
    AdminCertificateListView,
    AdminRevokeCertificateView,
    CertificateDownloadView,
    CertificateEligibilityCheckView,
    CertificateListView,
    CertificatePreviewView,
    CertificatePublicVerifyView,
)

urlpatterns = [
    path("certificates/", CertificateListView.as_view(), name="certificate_list"),
    path(
        "certificates/eligibility/",
        CertificateEligibilityCheckView.as_view(),
        name="certificate_eligibility",
    ),
    path(
        "certificates/<uuid:pk>/preview/",
        CertificatePreviewView.as_view(),
        name="certificate_preview",
    ),
    path(
        "certificates/<uuid:pk>/download/",
        CertificateDownloadView.as_view(),
        name="certificate_download",
    ),
    path(
        "certificates/verify/<str:certificate_id>/",
        CertificatePublicVerifyView.as_view(),
        name="certificate_verify",
    ),
    path("admin/certificates/", AdminCertificateListView.as_view(), name="admin_certificates"),
    path(
        "admin/certificates/<uuid:pk>/revoke/",
        AdminRevokeCertificateView.as_view(),
        name="admin_certificate_revoke",
    ),
]
