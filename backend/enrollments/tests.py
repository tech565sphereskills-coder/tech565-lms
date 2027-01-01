from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from curriculum.models import Module, Topic
from enrollments.models import Enrollment
from lessons.models import Lesson


class EnrollmentAccessAndLessonProgressTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.enr@tech565.edu",
            password="AdminPassword123!",
            first_name="Micheal",
            last_name="Eze",
            role="admin",
            is_staff=True,
        )
        self.student_a = User.objects.create_user(
            email="studentA@tech565.edu",
            password="StudPassword123!",
            first_name="Ada",
            last_name="Obi",
            role="student",
        )
        self.student_b = User.objects.create_user(
            email="studentB@tech565.edu",
            password="StudPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course_open = Course.objects.create(
            title="Python",
            slug="python-enr",
            short_description="Intro Python",
            description="Complete Python track",
            category=cat,
            status="published",
            requires_manual_approval=False,
        )
        self.course_gated = Course.objects.create(
            title="Enterprise Cybersecurity",
            slug="cyber-gated",
            short_description="Manual approval course",
            description="Requires admin approval",
            category=cat,
            status="published",
            requires_manual_approval=True,
        )
        mod1 = Module.objects.create(course=self.course_open, title="Mod 1", order=1)
        topic1 = Topic.objects.create(module=mod1, title="Syntax", order=1)
        self.lesson_1 = Lesson.objects.create(
            topic=topic1, title="Lesson 1", display_order=1, publication_status="published"
        )
        self.lesson_2 = Lesson.objects.create(
            topic=topic1, title="Lesson 2", display_order=2, publication_status="published"
        )
        mod_g = Module.objects.create(course=self.course_gated, title="Gated Mod", order=1)
        topic_g = Topic.objects.create(module=mod_g, title="Gated Topic", order=1)
        self.lesson_gated = Lesson.objects.create(
            topic=topic_g, title="Gated Lesson", display_order=1, publication_status="published"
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

    def test_unenrolled_student_cannot_access_lessons_and_progress_calculates_accurately(self):
        self._login(self.student_a.email, "StudPassword123!")

        # Unenrolled student blocked from lesson detail & completion (403)
        self.assertEqual(
            self.client.get(f"/api/v1/lessons/{self.lesson_1.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(f"/api/v1/lessons/{self.lesson_1.id}/complete/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Enroll in open course
        enr_res = self.client.post(
            "/api/v1/enrollments/",
            {"course": str(self.course_open.id), "selected_level": "Intermediate"},
            format="json",
        )
        self.assertEqual(enr_res.status_code, status.HTTP_201_CREATED)
        enr_id = enr_res.data["data"]["id"]
        self.assertEqual(enr_res.data["data"]["status"], "active")
        self.assertEqual(enr_res.data["data"]["progress_percentage"], 0)

        # Access lesson and complete lesson 1 of 2 -> 50% progress
        self.assertEqual(
            self.client.get(f"/api/v1/lessons/{self.lesson_1.id}/").status_code,
            status.HTTP_200_OK,
        )
        comp_1 = self.client.post(
            f"/api/v1/lessons/{self.lesson_1.id}/complete/",
            {"time_spent_seconds": 600},
            format="json",
        )
        self.assertEqual(comp_1.status_code, status.HTTP_200_OK)
        self.assertEqual(comp_1.data["data"]["enrollment"]["progress_percentage"], 50)
        self.assertEqual(comp_1.data["data"]["enrollment"]["completed_lessons_count"], 1)

        # Complete lesson 2 of 2 -> 100% progress & status becomes completed
        comp_2 = self.client.post(f"/api/v1/lessons/{self.lesson_2.id}/complete/")
        self.assertEqual(comp_2.data["data"]["enrollment"]["progress_percentage"], 100)
        self.assertEqual(comp_2.data["data"]["enrollment"]["status"], "completed")

        # Student progress endpoint reflects completed count
        summary = self.client.get("/api/v1/students/progress/")
        self.assertEqual(summary.data["data"]["enrolled_courses_count"], 1)
        self.assertEqual(summary.data["data"]["completed_lessons_count"], 2)
        self.assertEqual(summary.data["data"]["average_progress_percentage"], 100)

        # Student B cannot view Student A's enrollment record (403)
        self._login(self.student_b.email, "StudPassword123!")
        self.assertEqual(
            self.client.get(f"/api/v1/enrollments/{enr_id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_manual_approval_enrollment_blocks_lessons_until_admin_approves(self):
        self._login(self.student_a.email, "StudPassword123!")
        req_res = self.client.post(
            f"/api/v1/courses/{self.course_gated.id}/enroll/",
            {},
            format="json",
        )
        self.assertEqual(req_res.status_code, status.HTTP_201_CREATED)
        enr_id = req_res.data["data"]["enrollment"]["id"]
        self.assertEqual(req_res.data["data"]["enrollment"]["status"], "pending")

        # Pending enrollment still blocked from gated lessons
        self.assertEqual(
            self.client.get(f"/api/v1/lessons/{self.lesson_gated.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Student cannot self-approve
        self.assertEqual(
            self.client.post(f"/api/v1/enrollments/{enr_id}/approve/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin approves -> student gains lesson access
        self._login(self.admin.email, "AdminPassword123!")
        app_res = self.client.post(
            f"/api/v1/enrollments/{enr_id}/approve/",
            {"remarks": "Receipt verified."},
            format="json",
        )
        self.assertEqual(app_res.status_code, status.HTTP_200_OK)
        self.assertEqual(app_res.data["data"]["status"], "active")

        self._login(self.student_a.email, "StudPassword123!")
        self.assertEqual(
            self.client.get(f"/api/v1/lessons/{self.lesson_gated.id}/").status_code,
            status.HTTP_200_OK,
        )
