from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from audit_logs.models import AuditLog


class SiteSettingsApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.core@tech565.edu",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="Core",
            role="admin",
        )
        self.student = User.objects.create_user(
            email="stu.core@tech565.edu",
            password="StudPassword123!",
            first_name="Student",
            last_name="Core",
            role="student",
        )

    def test_public_read_and_admin_only_site_settings_update(self):
        res_pub = self.client.get("/api/v1/site-settings/")
        self.assertEqual(res_pub.status_code, status.HTTP_200_OK)
        self.assertEqual(res_pub.data["data"]["organization_name"], "TECH565 SPHERE SKILLS")

        self.client.force_authenticate(user=self.student)
        res_forbid = self.client.patch(
            "/api/v1/admin/site-settings/",
            {"hero_title": "Hacked Title"},
            format="json",
        )
        self.assertEqual(res_forbid.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        res_ok = self.client.patch(
            "/api/v1/admin/site-settings/",
            {"hero_title": "Master Modern Software Engineering"},
            format="json",
        )
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(
            res_ok.data["data"]["hero_title"], "Master Modern Software Engineering"
        )
        self.assertTrue(AuditLog.objects.filter(action="SITE_SETTINGS_UPDATED").exists())
