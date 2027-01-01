from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    CELERY_TASK_ALWAYS_EAGER=True,
)
class ContactInquiryTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.con@tech565.edu",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="Contact",
            role="admin",
        )
        self.student = User.objects.create_user(
            email="stu.con@tech565.edu",
            password="StudPassword123!",
            first_name="Student",
            last_name="Contact",
            role="student",
        )

    def test_public_contact_submission_and_admin_triage(self):
        res = self.client.post(
            "/api/v1/contact/",
            {
                "full_name": "Kelechi Nwosu",
                "email": "kelechi@example.com",
                "phone_number": "+2348099998888",
                "subject": "Cohort Schedule Inquiry",
                "message": "When does the next Full-Stack batch begin?",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        inquiry_id = res.data["data"]["id"]

        # Student cannot view admin contact inbox
        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.get("/api/v1/admin/contact/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin lists and resolves inquiry
        self.client.force_authenticate(user=self.admin)
        res_list = self.client.get("/api/v1/admin/contact/")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_list.data["results"]), 1)

        res_patch = self.client.patch(
            f"/api/v1/admin/contact/{inquiry_id}/",
            {"status": "resolved", "admin_notes": "Replied via email"},
            format="json",
        )
        self.assertEqual(res_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(res_patch.data["status"], "resolved")
