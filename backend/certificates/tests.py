import io
import os
import tempfile
from PIL import Image
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from audit_logs.models import AuditLog
from categories.models import CourseCategory
from certificates.models import Certificate, EmailDeliveryLog
from courses.models import Course
from curriculum.models import Module, Topic
from enrollments.models import Enrollment
from examinations.models import Examination, ExaminationAttempt, ExaminationResult
from lessons.models import Lesson
from payments.models import CertificatePayment, PaymentSettings


def _make_valid_png_upload(filename: str = "receipt.png") -> SimpleUploadedFile:
    buf = io.BytesIO()
    img = Image.new("RGB", (120, 80), color=(15, 75, 130))
    img.save(buf, format="PNG")
    return SimpleUploadedFile(filename, buf.getvalue(), content_type="image/png")


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_EAGER_PROPAGATES=True,
    MEDIA_ROOT=tempfile.mkdtemp(prefix="tech565_cert_media_"),
)
class CertificateAndPaymentWorkflowTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.cert@tech565.edu",
            password="AdminPassword123!",
            first_name="Ada",
            last_name="Admin",
            role="admin",
        )
        self.instructor = User.objects.create_user(
            email="inst.cert@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.student = User.objects.create_user(
            email="stu.cert@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            phone_number="+2348011112222",
            role="student",
        )
        self.other_student = User.objects.create_user(
            email="other.cert@tech565.edu",
            password="StudPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
        )

        cat = CourseCategory.objects.create(name="Programming", slug="prog-cert")
        self.course = Course.objects.create(
            title="Python Full-Stack Engineering",
            slug="python-fs-cert",
            short_description="Full stack track",
            description="Complete Python track",
            category=cat,
            instructor=self.instructor,
            status="published",
        )
        mod = Module.objects.create(course=self.course, title="Core", order=1)
        topic = Topic.objects.create(module=mod, title="Syntax", order=1)
        Lesson.objects.create(
            topic=topic, title="Lesson 1", display_order=1, publication_status="published"
        )
        self.enrollment = Enrollment.objects.create(
            student=self.student,
            course=self.course,
            status="active",
            progress_percentage=60,
        )
        self.exam = Examination.objects.create(
            course=self.course,
            title="Final Python Exam",
            total_questions=10,
            pass_mark_percentage=60,
            duration_minutes=60,
            publication_status="published",
            created_by=self.instructor,
        )
        from django.utils import timezone

        now = timezone.now()
        self.exam_attempt = ExaminationAttempt.objects.create(
            student=self.student,
            examination=self.exam,
            attempt_number=1,
            started_at=now,
            expires_at=now,
            status="graded",
        )

    def _make_student_eligible(self):
        self.enrollment.progress_percentage = 100
        self.enrollment.status = "completed"
        self.enrollment.save()
        ExaminationResult.objects.create(
            attempt=self.exam_attempt,
            student=self.student,
            examination=self.exam,
            total_questions=10,
            correct_answers=9,
            marks_obtained=90,
            total_marks=100,
            percentage=90,
            passed=True,
        )

    def test_eligibility_gate_and_full_certificate_payment_lifecycle(self):
        # 1. Incomplete student fails eligibility
        self.client.force_authenticate(user=self.student)
        res = self.client.get(f"/api/v1/certificates/eligibility/?course={self.course.id}")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(res.data["data"]["eligible"])
        self.assertIsNone(res.data["data"]["certificate"])

        # Cannot initialize certificate payment before completing requirements
        PaymentSettings.objects.create(certificate_fee=15000)
        res_unready = self.client.post(
            "/api/v1/payments/certificate/",
            {"course_id": str(self.course.id)},
            format="json",
        )
        self.assertEqual(res_unready.status_code, status.HTTP_403_FORBIDDEN)

        # 2. Complete lessons & pass exam -> eligible certificate generated with random ID
        self._make_student_eligible()
        res_elig = self.client.get(f"/api/v1/certificates/eligibility/?course={self.course.id}")
        self.assertEqual(res_elig.status_code, status.HTTP_200_OK)
        self.assertTrue(res_elig.data["data"]["eligible"])
        cert_data = res_elig.data["data"]["certificate"]
        self.assertEqual(cert_data["status"], "eligible_unpaid")
        self.assertTrue(cert_data["certificate_id"].startswith("TECH565-"))
        cert_uuid = cert_data["id"]

        # 3. Preview works with Moniepoint instructions; download strictly blocked (403) before admin approval
        res_preview = self.client.get(f"/api/v1/certificates/{cert_uuid}/preview/")
        self.assertEqual(res_preview.status_code, status.HTTP_200_OK)
        self.assertEqual(res_preview.data["data"]["payment_instructions"]["account_number"], "8103273004")
        self.assertEqual(res_preview.data["data"]["payment_instructions"]["account_name"], "TECH565SPHERESKILLS")

        res_dl_blocked = self.client.get(f"/api/v1/certificates/{cert_uuid}/download/")
        self.assertEqual(res_dl_blocked.status_code, status.HTTP_403_FORBIDDEN)

        # 4. Initialize certificate payment
        res_pay = self.client.post(
            "/api/v1/payments/certificate/",
            {"course_id": str(self.course.id), "transaction_reference": "MONIE-REF-991"},
            format="json",
        )
        self.assertEqual(res_pay.status_code, status.HTTP_201_CREATED)
        payment_id = res_pay.data["data"]["id"]
        self.assertEqual(res_pay.data["data"]["status"], "pending")

        # 5. Reject fake/corrupted upload
        corrupt_file = SimpleUploadedFile("bad.png", b"NOT_AN_IMAGE", content_type="image/png")
        res_bad = self.client.post(
            f"/api/v1/payments/{payment_id}/upload-receipt/",
            {"receipt": corrupt_file},
            format="multipart",
        )
        self.assertEqual(res_bad.status_code, status.HTTP_400_BAD_REQUEST)

        # 6. Upload valid receipt -> status is strictly under_review (NEVER auto-approved)
        res_up = self.client.post(
            f"/api/v1/payments/{payment_id}/upload-receipt/",
            {"receipt": _make_valid_png_upload(), "transaction_reference": "MONIE-REF-992"},
            format="multipart",
        )
        self.assertEqual(res_up.status_code, status.HTTP_200_OK)
        self.assertEqual(res_up.data["data"]["status"], "under_review")

        # Non-admin (student or instructor) cannot approve payments (403)
        self.client.force_authenticate(user=self.instructor)
        res_non_admin = self.client.post(
            f"/api/v1/admin/payments/{payment_id}/approve/",
            {"remarks": "Trying self approve"},
            format="json",
        )
        self.assertEqual(res_non_admin.status_code, status.HTTP_403_FORBIDDEN)

        # Other student cannot view student's payment
        self.client.force_authenticate(user=self.other_student)
        res_other = self.client.get(f"/api/v1/payments/{payment_id}/status/")
        self.assertEqual(res_other.status_code, status.HTTP_404_NOT_FOUND)

        # 7. Admin approves payment -> generates PDF+QR, sends email with PDF attachment, logs delivery
        mail.outbox.clear()
        self.client.force_authenticate(user=self.admin)
        with self.captureOnCommitCallbacks(execute=True):
            res_app = self.client.post(
                f"/api/v1/admin/payments/{payment_id}/approve/",
                {"remarks": "Moniepoint credit confirmed"},
                format="json",
            )
        self.assertEqual(res_app.status_code, status.HTTP_200_OK)
        self.assertEqual(res_app.data["data"]["status"], "approved")

        # Duplicate approval blocked
        res_dup = self.client.post(
            f"/api/v1/admin/payments/{payment_id}/approve/",
            {"remarks": "Double click"},
            format="json",
        )
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)

        cert = Certificate.objects.get(pk=cert_uuid)
        self.assertEqual(cert.status, "issued")
        self.assertEqual(cert.email_sent_status, "sent")
        self.assertTrue(bool(cert.pdf_file))
        self.assertTrue(bool(cert.qr_code_image))
        self.assertTrue(
            EmailDeliveryLog.objects.filter(
                related_certificate=cert, status="sent"
            ).exists()
        )
        self.assertTrue(AuditLog.objects.filter(action="CERTIFICATE_PAYMENT_APPROVED").exists())

        # Student receives email with attached PDF certificate
        student_emails = [m for m in mail.outbox if self.student.email in m.to]
        self.assertEqual(len(student_emails), 1)
        self.assertGreaterEqual(len(student_emails[0].attachments), 1)
        att_name, att_bytes, att_mime = student_emails[0].attachments[0]
        self.assertTrue(att_name.endswith(".pdf"))
        self.assertEqual(att_mime, "application/pdf")
        self.assertTrue(att_bytes.startswith(b"%PDF-"))

        # 8. Student downloads PDF; other student blocked (403)
        self.client.force_authenticate(user=self.other_student)
        self.assertEqual(
            self.client.get(f"/api/v1/certificates/{cert_uuid}/download/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.student)
        res_dl = self.client.get(f"/api/v1/certificates/{cert_uuid}/download/")
        self.assertEqual(res_dl.status_code, status.HTTP_200_OK)
        pdf_content = b"".join(res_dl.streaming_content)
        self.assertTrue(pdf_content.startswith(b"%PDF-"))

        # 9. Public verification endpoint works anonymously without leaking private PII
        self.client.force_authenticate(user=None)
        res_pub = self.client.get(f"/api/v1/certificates/verify/{cert.certificate_id}/")
        self.assertEqual(res_pub.status_code, status.HTTP_200_OK)
        self.assertEqual(res_pub.data["data"]["status"], "valid")
        self.assertTrue(res_pub.data["data"]["valid"])
        self.assertEqual(res_pub.data["data"]["student_name"], "Chiamaka Okafor")
        self.assertNotIn("email", res_pub.data["data"])
        self.assertNotIn("phone_number", res_pub.data["data"])

        # 10. Admin revokes certificate -> public verify shows revoked & download blocked
        self.client.force_authenticate(user=self.admin)
        res_rev = self.client.post(
            f"/api/v1/admin/certificates/{cert_uuid}/revoke/",
            {"reason": "Academic misconduct"},
            format="json",
        )
        self.assertEqual(res_rev.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=None)
        res_pub_rev = self.client.get(f"/api/v1/certificates/verify/{cert.certificate_id}/")
        self.assertEqual(res_pub_rev.status_code, status.HTTP_200_OK)
        self.assertEqual(res_pub_rev.data["data"]["status"], "revoked")
        self.assertFalse(res_pub_rev.data["data"]["valid"])

        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.get(f"/api/v1/certificates/{cert_uuid}/download/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
