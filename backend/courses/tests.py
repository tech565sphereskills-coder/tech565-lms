from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course


class CategoriesCoursesAndCurriculumTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.c@tech565.edu",
            password="AdminPassword123!",
            first_name="Micheal",
            last_name="Eze",
            role="admin",
            is_staff=True,
        )
        self.assigned_inst = User.objects.create_user(
            email="inst1@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.other_inst = User.objects.create_user(
            email="inst2@tech565.edu",
            password="InstPassword123!",
            first_name="Other",
            last_name="Instructor",
            role="instructor",
        )
        self.student = User.objects.create_user(
            email="stu.c@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )

    def _login(self, email: str, password: str):
        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {res.data['data']['access']}"
        )

    def test_seed_catalog_populates_dynamic_courses_and_public_filtering(self):
        call_command("seed_catalog")
        self.assertEqual(Course.objects.count(), 55)

        cat_res = self.client.get("/api/v1/courses/categories/")
        self.assertEqual(cat_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(cat_res.data["count"], 7)

        courses_res = self.client.get("/api/v1/courses/?search=Python")
        self.assertEqual(courses_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(courses_res.data["count"], 1)

        py_detail = self.client.get("/api/v1/courses/python/")
        self.assertEqual(py_detail.status_code, status.HTTP_200_OK)
        course_id = py_detail.data["id"]

        outline = self.client.get(f"/api/v1/courses/{course_id}/curriculum/")
        self.assertEqual(outline.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(outline.data["data"]), 4)

    def test_admin_creates_category_and_course_while_instructor_scope_is_enforced(self):
        self._login(self.admin.email, "AdminPassword123!")
        cat_res = self.client.post(
            "/api/v1/admin/categories/",
            {"name": "Cloud & DevOps", "description": "Cloud native tracks"},
            format="json",
        )
        self.assertEqual(cat_res.status_code, status.HTTP_201_CREATED)
        cat_id = cat_res.data["data"]["id"]

        course_res = self.client.post(
            "/api/v1/admin/courses/",
            {
                "title": "Kubernetes Architecture",
                "short_description": "Orchestrate containers in production.",
                "description": "Deep Kubernetes architecture training.",
                "category": cat_id,
                "difficulty_level": "Advanced",
                "instructor": str(self.assigned_inst.id),
                "price": "85000.00",
                "price_display": "₦85,000",
                "status": "published",
            },
            format="json",
        )
        self.assertEqual(course_res.status_code, status.HTTP_201_CREATED)
        course_id = course_res.data["data"]["id"]

        # Assigned instructor can update & add curriculum module
        self._login(self.assigned_inst.email, "InstPassword123!")
        patch_ok = self.client.patch(
            f"/api/v1/admin/courses/{course_id}/",
            {"duration": "10 Weeks"},
            format="json",
        )
        self.assertEqual(patch_ok.status_code, status.HTTP_200_OK)

        mod_ok = self.client.post(
            "/api/v1/curriculum/modules/",
            {"course": course_id, "title": "Module 1: Control Plane", "order": 1},
            format="json",
        )
        self.assertEqual(mod_ok.status_code, status.HTTP_201_CREATED)

        # Unassigned instructor is blocked with 403
        self._login(self.other_inst.email, "InstPassword123!")
        patch_denied = self.client.patch(
            f"/api/v1/admin/courses/{course_id}/",
            {"duration": "1 Week"},
            format="json",
        )
        self.assertEqual(patch_denied.status_code, status.HTTP_403_FORBIDDEN)

        # Student cannot create categories or courses (403)
        self._login(self.student.email, "StudPassword123!")
        self.assertEqual(
            self.client.post(
                "/api/v1/admin/categories/",
                {"name": "Hack"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
