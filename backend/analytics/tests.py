from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from enrollments.models import Enrollment


class AnalyticsDashboardTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.ana@tech565.edu",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="Analytics",
            role="admin",
        )
        self.instructor = User.objects.create_user(
            email="inst.ana@tech565.edu",
            password="InstPassword123!",
            first_name="Inst",
            last_name="Analytics",
            role="instructor",
        )
        self.student = User.objects.create_user(
            email="stu.ana@tech565.edu",
            password="StudPassword123!",
            first_name="Stu",
            last_name="Analytics",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Cloud", slug="cloud-ana")
        self.course = Course.objects.create(
            title="Cloud Engineering",
            slug="cloud-ana-course",
            short_description="Cloud",
            description="Cloud course",
            category=cat,
            instructor=self.instructor,
            status="published",
        )
        Enrollment.objects.create(
            student=self.student,
            course=self.course,
            status="completed",
            progress_percentage=100,
        )

    def test_analytics_and_dashboard_rbac(self):
        # Student forbidden from admin & instructor analytics
        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.get("/api/v1/admin/analytics/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/v1/instructor/analytics/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Instructor forbidden from admin dashboard, allowed instructor analytics
        self.client.force_authenticate(user=self.instructor)
        self.assertEqual(
            self.client.get("/api/v1/admin/dashboard/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        res_inst = self.client.get("/api/v1/instructor/analytics/")
        self.assertEqual(res_inst.status_code, status.HTTP_200_OK)
        self.assertEqual(res_inst.data["data"]["enrollments"]["completed"], 1)

        # Admin gets real aggregated dashboard & filtered analytics
        self.client.force_authenticate(user=self.admin)
        res_dash = self.client.get("/api/v1/admin/dashboard/")
        self.assertEqual(res_dash.status_code, status.HTTP_200_OK)
        self.assertEqual(res_dash.data["data"]["overview"]["courses"]["published"], 1)
        self.assertEqual(
            res_dash.data["data"]["overview"]["enrollments"]["average_progress_percentage"],
            100.0,
        )
