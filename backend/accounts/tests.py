import hashlib
import os
from django.core import mail
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import EmailVerificationToken, User
from accounts.services import AuthService
from audit_logs.models import AuditLog
from config.settings.base import build_databases_config


class Phase1AuthAndRBACTests(APITestCase):
    def test_postgres_database_url_configuration(self):
        prev = os.environ.get("DATABASE_URL")
        try:
            os.environ["DATABASE_URL"] = (
                "postgresql://tech565_user:pass%21@pg.internal:5432/tech565_db?sslmode=require"
            )
            cfg = build_databases_config()["default"]
            self.assertEqual(cfg["ENGINE"], "django.db.backends.postgresql")
            self.assertEqual(cfg["NAME"], "tech565_db")
            self.assertEqual(cfg["USER"], "tech565_user")
            self.assertEqual(cfg["PASSWORD"], "pass!")
            self.assertEqual(cfg["OPTIONS"]["sslmode"], "require")
        finally:
            if prev is None:
                os.environ.pop("DATABASE_URL", None)
            else:
                os.environ["DATABASE_URL"] = prev

    def test_student_registration_validation_and_single_use_email_verification(self):
        # Password confirmation mismatch fails
        bad_pwd = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Chiamaka",
                "last_name": "Okafor",
                "email": "chi@tech565.edu",
                "phone_number": "+2348012345678",
                "password": "StrongPassword123",
                "password_confirmation": "MismatchPassword",
            },
            format="json",
        )
        self.assertEqual(bad_pwd.status_code, status.HTTP_400_BAD_REQUEST)

        # Invalid phone fails
        bad_phone = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Chiamaka",
                "last_name": "Okafor",
                "email": "chi@tech565.edu",
                "phone_number": "not-a-phone",
                "password": "StrongPassword123",
                "password_confirmation": "StrongPassword123",
            },
            format="json",
        )
        self.assertEqual(bad_phone.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid registration succeeds, forces role=student, creates profile & audit log
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(
                "/api/v1/auth/register/",
                {
                    "first_name": "Chiamaka",
                    "last_name": "Okafor",
                    "email": "chi@tech565.edu",
                    "phone_number": "+2348012345678",
                    "learning_preference": "One-on-One Mentorship",
                    "skill_level": "Intermediate",
                    "selected_course": "python",
                    "role": "admin",
                    "password": "StrongPassword123",
                    "password_confirmation": "StrongPassword123",
                },
                format="json",
            )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res.data["success"])
        self.assertEqual(res.data["data"]["user"]["role"], "student")
        self.assertEqual(len(mail.outbox), 1)
        self.assertNotIn("dev_verification_code", res.data["data"])
        self.assertTrue(AuditLog.objects.filter(action="USER_REGISTERED").exists())

        # Duplicate email rejected
        dup = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Dup",
                "last_name": "User",
                "email": "CHI@tech565.edu",
                "phone_number": "+2348012345679",
                "password": "StrongPassword123",
                "password_confirmation": "StrongPassword123",
            },
            format="json",
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Extract sent code from email body
        code = mail.outbox[0].body.strip().split()[-1]
        verify_ok = self.client.post(
            "/api/v1/auth/verify-email/",
            {"email": "chi@tech565.edu", "code": code},
            format="json",
        )
        self.assertEqual(verify_ok.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_ok.data["data"]["verified"])

        # Reusing same verification code fails
        verify_reuse = self.client.post(
            "/api/v1/auth/verify-email/",
            {"email": "chi@tech565.edu", "code": code},
            format="json",
        )
        self.assertEqual(verify_reuse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_logout_blacklist_password_change_and_reset(self):
        user = User.objects.create_user(
            email="student@tech565.edu",
            password="InitialPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
            is_verified=True,
        )
        login_res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "student@tech565.edu", "password": "InitialPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data["data"]["access"]
        refresh = login_res.data["data"]["refresh"]

        # Password change
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        bad_chg = self.client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "WrongPassword",
                "new_password": "ChangedPassword123!",
                "new_password_confirmation": "ChangedPassword123!",
            },
            format="json",
        )
        self.assertEqual(bad_chg.status_code, status.HTTP_400_BAD_REQUEST)

        ok_chg = self.client.post(
            "/api/v1/auth/password/change/",
            {
                "current_password": "InitialPassword123!",
                "new_password": "ChangedPassword123!",
                "new_password_confirmation": "ChangedPassword123!",
            },
            format="json",
        )
        self.assertEqual(ok_chg.status_code, status.HTTP_200_OK)

        # Logout blacklists refresh token
        logout_res = self.client.post(
            "/api/v1/auth/logout/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        refresh_after = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(refresh_after.status_code, status.HTTP_401_UNAUTHORIZED)

        # Password reset confirm (refresh after password change so token reflects latest hash)
        user.refresh_from_db()
        token = AuthService.build_password_reset_token(user)
        reset_res = self.client.post(
            "/api/v1/auth/password/reset/confirm/",
            {"token": token, "password": "ResetPassword789!"},
            format="json",
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertTrue(user.check_password("ResetPassword789!"))

    def test_admin_provisioning_activation_audit_and_swagger(self):
        admin = User.objects.create_user(
            email="admin@tech565.edu",
            password="AdminPassword123!",
            first_name="Micheal",
            last_name="Eze",
            role="admin",
            is_staff=True,
        )
        student = User.objects.create_user(
            email="s1@tech565.edu",
            password="StudPassword123!",
            first_name="Ada",
            last_name="Obi",
            role="student",
        )

        # Student denied admin endpoints and audit logs
        s_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": student.email, "password": "StudPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {s_login.data['data']['access']}"
        )
        self.assertEqual(
            self.client.get("/api/v1/admin/users/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/v1/audit-logs/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin provisions instructor and toggles deactivation
        a_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": admin.email, "password": "AdminPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {a_login.data['data']['access']}"
        )
        created = self.client.post(
            "/api/v1/admin/users/",
            {
                "first_name": "Oludare",
                "last_name": "Micheal",
                "email": "oludare@tech565.edu",
                "phone_number": "+2348103273004",
                "role": "instructor",
                "password": "InstructorPass123!",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        inst_id = created.data["data"]["id"]

        deact = self.client.post(f"/api/v1/admin/users/{inst_id}/deactivate/")
        self.assertEqual(deact.status_code, status.HTTP_200_OK)

        # Deactivated instructor cannot log in
        self.client.credentials()
        blocked = self.client.post(
            "/api/v1/auth/login/",
            {"email": "oludare@tech565.edu", "password": "InstructorPass123!"},
            format="json",
        )
        self.assertEqual(blocked.status_code, status.HTTP_401_UNAUTHORIZED)

        # OpenAPI schema (JSON) & Swagger route resolution
        schema_res = self.client.get(
            "/api/v1/schema/",
            HTTP_ACCEPT="application/vnd.oai.openapi+json",
        )
        self.assertEqual(schema_res.status_code, status.HTTP_200_OK)
        self.assertIn("/api/v1/auth/login/", schema_res.data["paths"])
        from django.urls import resolve

        self.assertEqual(resolve("/api/v1/docs/").url_name, "swagger_ui")

    def test_pending_approval_jwt_blacklist_deletion_and_admin_enrollment(self):
        from courses.models import Course
        from categories.models import CourseCategory

        admin = User.objects.create_superuser(
            email="leadadmin@tech565.edu",
            password="AdminPassword123!",
            first_name="Lead",
            last_name="Admin",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        course = Course.objects.create(
            title="Python Mastery",
            slug="python-mastery-test",
            category=cat,
            difficulty_level="Beginner",
            duration="8 Weeks",
            price_display="₦50,000",
        )

        # 1. Student registers -> pending, inactive, no tokens returned
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "first_name": "Ada",
                "last_name": "Lovelace",
                "email": "ada.pending@tech565.edu",
                "password": "StrongPassword123",
                "password_confirmation": "StrongPassword123",
            },
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self.assertTrue(reg.data["data"]["requires_admin_approval"])
        self.assertNotIn("access", reg.data["data"])
        student_id = reg.data["data"]["user"]["id"]
        self.assertEqual(reg.data["data"]["user"]["status"], "pending")

        # 2. Pending student cannot log in
        pending_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "ada.pending@tech565.edu", "password": "StrongPassword123"},
            format="json",
        )
        self.assertEqual(pending_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # 3. Admin signs in, approves student, and enrolls them in course
        a_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "leadadmin@tech565.edu", "password": "AdminPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {a_login.data['data']['access']}"
        )
        approve = self.client.post(f"/api/v1/admin/users/{student_id}/activate/")
        self.assertEqual(approve.status_code, status.HTTP_200_OK)
        self.assertEqual(approve.data["data"]["status"], "active")

        enroll = self.client.post(
            "/api/v1/enrollments/",
            {"student": student_id, "course": str(course.id), "selected_level": "Beginner"},
            format="json",
        )
        self.assertEqual(enroll.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(enroll.data["data"]["student"]), student_id)

        # 4. Approved student can now log in and get tokens
        self.client.credentials()
        s_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "ada.pending@tech565.edu", "password": "StrongPassword123"},
            format="json",
        )
        self.assertEqual(s_login.status_code, status.HTTP_200_OK)
        s_refresh = s_login.data["data"]["refresh"]

        # 5. Admin deactivates student -> refresh token is blacklisted immediately
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {a_login.data['data']['access']}"
        )
        deact = self.client.post(f"/api/v1/admin/users/{student_id}/deactivate/")
        self.assertEqual(deact.status_code, status.HTTP_200_OK)

        self.client.credentials()
        refresh_attempt = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": s_refresh},
            format="json",
        )
        self.assertEqual(refresh_attempt.status_code, status.HTTP_401_UNAUTHORIZED)

        # 6. Admin cannot delete themselves, but can delete student permanently
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {a_login.data['data']['access']}"
        )
        self_del = self.client.delete(f"/api/v1/admin/users/{admin.id}/")
        self.assertEqual(self_del.status_code, status.HTTP_400_BAD_REQUEST)

        stu_del = self.client.delete(f"/api/v1/admin/users/{student_id}/")
        self.assertEqual(stu_del.status_code, status.HTTP_200_OK)
        self.assertFalse(User.objects.filter(pk=student_id).exists())
