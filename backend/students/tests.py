from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User


class StudentAndInstructorProfileRBACTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="stu.rb@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )
        self.instructor = User.objects.create_user(
            email="inst.rb@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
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

    def test_student_own_profile_and_cross_role_blocks(self):
        self._login(self.student.email, "StudPassword123!")
        me = self.client.get("/api/v1/students/me/")
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["data"]["email"], self.student.email)

        patched = self.client.patch(
            "/api/v1/students/profile/",
            {"bio": "Aspiring Python & Cloud Engineer", "location": "Lagos"},
            format="json",
        )
        self.assertEqual(patched.status_code, status.HTTP_200_OK)
        self.assertEqual(patched.data["data"]["location"], "Lagos")

        prog = self.client.get("/api/v1/students/progress/")
        self.assertEqual(prog.status_code, status.HTTP_200_OK)

        # Student cannot access instructor-only or admin student routes
        self.assertEqual(
            self.client.get("/api/v1/instructors/me/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/v1/instructors/students/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get("/api/v1/admin/students/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_instructor_profile_and_student_roster_isolation(self):
        self._login(self.instructor.email, "InstPassword123!")
        me = self.client.patch(
            "/api/v1/instructors/me/",
            {"title": "Lead Full-Stack Developer", "years_of_experience": 15},
            format="json",
        )
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["data"]["years_of_experience"], 15)

        roster = self.client.get("/api/v1/instructors/students/")
        self.assertEqual(roster.status_code, status.HTTP_200_OK)
        self.assertEqual(roster.data["count"], 1)
        self.assertEqual(roster.data["results"][0]["email"], self.student.email)

        # Instructor cannot hit admin instructors endpoint
        self.assertEqual(
            self.client.get("/api/v1/admin/instructors/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
