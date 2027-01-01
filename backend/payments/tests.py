import hashlib
import hmac
import json
import tempfile
from unittest.mock import patch
from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from certificates.models import Certificate
from courses.models import Course
from enrollments.models import Enrollment
from payments.models import CertificatePayment, PaymentSettings


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_EAGER_PROPAGATES=True,
)
class PaymentSettingsAndRejectionTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.pay@tech565.edu",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="Pay",
            role="admin",
        )
        self.student = User.objects.create_user(
            email="stu.pay@tech565.edu",
            password="StudPassword123!",
            first_name="Bola",
            last_name="Tinubu",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Web Dev", slug="web-pay")
        self.course = Course.objects.create(
            title="Django REST APIs",
            slug="drf-pay",
            short_description="DRF",
            description="DRF course",
            category=cat,
            status="published",
        )
        Enrollment.objects.create(
            student=self.student,
            course=self.course,
            status="completed",
            progress_percentage=100,
        )

    def test_unconfigured_certificate_fee_rejected_and_admin_can_configure_and_reject(self):
        # Default fee is 0 -> creating payment fails cleanly instead of inventing a price
        self.client.force_authenticate(user=self.student)
        res_zero = self.client.post(
            "/api/v1/payments/certificate/",
            {"course_id": str(self.course.id)},
            format="json",
        )
        self.assertEqual(res_zero.status_code, status.HTTP_400_BAD_REQUEST)

        # Student cannot modify fee settings
        res_forbid = self.client.patch(
            "/api/v1/admin/payments/settings/",
            {"certificate_fee": "25000.00"},
            format="json",
        )
        self.assertEqual(res_forbid.status_code, status.HTTP_403_FORBIDDEN)

        # Admin configures fee
        self.client.force_authenticate(user=self.admin)
        res_cfg = self.client.patch(
            "/api/v1/admin/payments/settings/",
            {"certificate_fee": "25000.00"},
            format="json",
        )
        self.assertEqual(res_cfg.status_code, status.HTTP_200_OK)
        self.assertEqual(PaymentSettings.get_settings().certificate_fee, 25000)

        # Student creates payment & rejects empty rejection reason
        self.client.force_authenticate(user=self.student)
        res_create = self.client.post(
            "/api/v1/payments/certificate/",
            {"course_id": str(self.course.id)},
            format="json",
        )
        self.assertEqual(res_create.status_code, status.HTTP_201_CREATED)
        pid = res_create.data["data"]["id"]

        self.client.force_authenticate(user=self.admin)
        res_rej_empty = self.client.post(
            f"/api/v1/admin/payments/{pid}/reject/",
            {"remarks": ""},
            format="json",
        )
        self.assertEqual(res_rej_empty.status_code, status.HTTP_400_BAD_REQUEST)

        res_rej = self.client.post(
            f"/api/v1/admin/payments/{pid}/reject/",
            {"remarks": "Receipt blurry and reference mismatched"},
            format="json",
        )
        self.assertEqual(res_rej.status_code, status.HTTP_200_OK)
        payment = CertificatePayment.objects.get(pk=pid)
        self.assertEqual(payment.status, "rejected")
        self.assertEqual(payment.certificate.status, "eligible_unpaid")


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_EAGER_PROPAGATES=True,
    MEDIA_ROOT=tempfile.mkdtemp(prefix="tech565_gw_media_"),
)
class GatewayCheckoutAndWebhookTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="stu.gw@tech565.edu",
            password="StudPassword123!",
            first_name="Ngozi",
            last_name="Iweala",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Data Analytics", slug="data-gw")
        self.cert_course = Course.objects.create(
            title="Power BI Mastery",
            slug="powerbi-gw",
            short_description="Power BI",
            description="Complete BI",
            category=cat,
            status="published",
        )
        self.paid_course = Course.objects.create(
            title="Cloud Architecture",
            slug="cloud-gw",
            short_description="Cloud",
            description="Cloud paid course",
            category=cat,
            price=45000,
            status="published",
        )
        Enrollment.objects.create(
            student=self.student,
            course=self.cert_course,
            status="completed",
            progress_percentage=100,
        )
        PaymentSettings.objects.create(certificate_fee=15000)

    def test_unconfigured_gateways_fail_closed_with_503(self):
        self.client.force_authenticate(user=self.student)
        with override_settings(PAYSTACK_SECRET_KEY="", FLUTTERWAVE_SECRET_KEY=""):
            res_ps = self.client.post(
                "/api/v1/payments/checkout/",
                {"gateway": "paystack", "purpose": "certificate", "course_id": str(self.cert_course.id)},
                format="json",
            )
            self.assertEqual(res_ps.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

            res_fw = self.client.post(
                "/api/v1/payments/checkout/",
                {"gateway": "flutterwave", "purpose": "course", "course_id": str(self.paid_course.id)},
                format="json",
            )
            self.assertEqual(res_fw.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    @override_settings(PAYSTACK_SECRET_KEY="sk_test_paystack_secret")
    @patch("payments.gateways._post_json")
    def test_paystack_checkout_and_hmac_webhook_issuance(self, mock_post):
        mock_post.return_value = {
            "status": True,
            "data": {
                "authorization_url": "https://checkout.paystack.com/test123",
                "access_code": "acc_123",
            },
        }
        self.client.force_authenticate(user=self.student)
        res_init = self.client.post(
            "/api/v1/payments/checkout/",
            {"gateway": "paystack", "purpose": "certificate", "course_id": str(self.cert_course.id)},
            format="json",
        )
        self.assertEqual(res_init.status_code, status.HTTP_201_CREATED)
        ref = res_init.data["data"]["gateway_reference"]
        cert_id = res_init.data["data"]["certificate"]
        self.assertEqual(
            res_init.data["data"]["gateway_checkout_url"],
            "https://checkout.paystack.com/test123",
        )

        # Invalid signature rejected
        self.client.force_authenticate(user=None)
        body_bytes = json.dumps(
            {"event": "charge.success", "data": {"reference": ref, "amount": 1500000}}
        ).encode("utf-8")
        res_bad_sig = self.client.post(
            "/api/v1/payments/webhooks/paystack/",
            data=body_bytes,
            content_type="application/json",
            HTTP_X_PAYSTACK_SIGNATURE="invalid_hex",
        )
        self.assertEqual(res_bad_sig.status_code, status.HTTP_403_FORBIDDEN)

        # Valid HMAC-SHA512 webhook approves & issues PDF certificate
        valid_sig = hmac.new(
            b"sk_test_paystack_secret", body_bytes, hashlib.sha512
        ).hexdigest()
        mail.outbox.clear()
        with self.captureOnCommitCallbacks(execute=True):
            res_ok = self.client.post(
                "/api/v1/payments/webhooks/paystack/",
                data=body_bytes,
                content_type="application/json",
                HTTP_X_PAYSTACK_SIGNATURE=valid_sig,
            )
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.assertTrue(res_ok.data["data"]["processed"])
        cert = Certificate.objects.get(pk=cert_id)
        self.assertEqual(cert.status, "issued")
        self.assertEqual(cert.email_sent_status, "sent")
        self.assertEqual(len(mail.outbox), 1)

        # Replay of webhook is idempotent
        res_replay = self.client.post(
            "/api/v1/payments/webhooks/paystack/",
            data=body_bytes,
            content_type="application/json",
            HTTP_X_PAYSTACK_SIGNATURE=valid_sig,
        )
        self.assertEqual(res_replay.status_code, status.HTTP_200_OK)
        self.assertTrue(res_replay.data["data"]["already_approved"])

    @override_settings(
        FLUTTERWAVE_SECRET_KEY="FLWSECK_TEST_SECRET",
        FLUTTERWAVE_WEBHOOK_HASH="flw-hash-secret",
    )
    @patch("payments.gateways._post_json")
    def test_flutterwave_course_checkout_and_webhook_activates_enrollment(self, mock_post):
        mock_post.return_value = {
            "status": "success",
            "data": {"link": "https://checkout.flutterwave.com/v3/hosted/pay/flw123"},
        }
        self.client.force_authenticate(user=self.student)
        res_init = self.client.post(
            "/api/v1/payments/checkout/",
            {"gateway": "flutterwave", "purpose": "course", "course_id": str(self.paid_course.id)},
            format="json",
        )
        self.assertEqual(res_init.status_code, status.HTTP_201_CREATED)
        ref = res_init.data["data"]["gateway_reference"]

        self.client.force_authenticate(user=None)
        payload = {
            "event": "charge.completed",
            "data": {"tx_ref": ref, "status": "successful", "amount": 45000},
        }
        res_bad = self.client.post(
            "/api/v1/payments/webhooks/flutterwave/",
            payload,
            format="json",
            HTTP_VERIF_HASH="wrong-hash",
        )
        self.assertEqual(res_bad.status_code, status.HTTP_403_FORBIDDEN)

        res_ok = self.client.post(
            "/api/v1/payments/webhooks/flutterwave/",
            payload,
            format="json",
            HTTP_VERIF_HASH="flw-hash-secret",
        )
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        enr = Enrollment.objects.get(student=self.student, course=self.paid_course)
        self.assertEqual(enr.status, "active")
        self.assertEqual(enr.payment_gateway, "flutterwave")
