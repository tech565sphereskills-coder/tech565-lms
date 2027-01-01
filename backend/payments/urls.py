from django.urls import path
from .views import (
    AdminApprovePaymentView,
    AdminPaymentListView,
    AdminPaymentSettingsView,
    AdminRejectPaymentView,
    CertificatePaymentCreateView,
    CourseTuitionPaymentCreateView,
    FlutterwaveWebhookView,
    GatewayCheckoutInitializeView,
    PaymentReceiptUploadView,
    PaymentSettingsPublicView,
    PaymentStatusView,
    PaystackWebhookView,
    StudentPaymentListView,
)

urlpatterns = [
    path("payments/", StudentPaymentListView.as_view(), name="payment-list"),
    path("payments/settings/", PaymentSettingsPublicView.as_view(), name="payment-settings"),
    path("payments/certificate/", CertificatePaymentCreateView.as_view(), name="payment-certificate-create"),
    path("payments/course/", CourseTuitionPaymentCreateView.as_view(), name="payment-course-create"),
    path("payments/checkout/", GatewayCheckoutInitializeView.as_view(), name="payment-gateway-checkout"),
    path("payments/webhooks/paystack/", PaystackWebhookView.as_view(), name="payment-webhook-paystack"),
    path("payments/webhooks/flutterwave/", FlutterwaveWebhookView.as_view(), name="payment-webhook-flutterwave"),
    path("payments/<uuid:payment_id>/upload-receipt/", PaymentReceiptUploadView.as_view(), name="payment-upload-receipt"),
    path("payments/<uuid:payment_id>/status/", PaymentStatusView.as_view(), name="payment-status"),
    path("admin/payments/", AdminPaymentListView.as_view(), name="admin-payment-list"),
    path("admin/payments/settings/", AdminPaymentSettingsView.as_view(), name="admin-payment-settings"),
    path("admin/payments/<uuid:payment_id>/approve/", AdminApprovePaymentView.as_view(), name="admin-payment-approve"),
    path("admin/payments/<uuid:payment_id>/reject/", AdminRejectPaymentView.as_view(), name="admin-payment-reject"),
]
