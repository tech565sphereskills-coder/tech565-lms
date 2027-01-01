from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from enrollments.models import Enrollment


class MessagingIsolationTests(APITestCase):
    def setUp(self):
        self.instructor = User.objects.create_user(
            email="inst.msg@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.other_instructor = User.objects.create_user(
            email="inst2.msg@tech565.edu",
            password="InstPassword123!",
            first_name="Jane",
            last_name="Doe",
            role="instructor",
        )
        self.stu_a = User.objects.create_user(
            email="stuA.msg@tech565.edu",
            password="StudPassword123!",
            first_name="Ada",
            last_name="Eze",
            role="student",
        )
        self.stu_b = User.objects.create_user(
            email="stuB.msg@tech565.edu",
            password="StudPassword123!",
            first_name="Musa",
            last_name="Bello",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Data", slug="data-msg")
        self.course = Course.objects.create(
            title="SQL Mastery",
            slug="sql-msg",
            short_description="SQL",
            description="SQL course",
            category=cat,
            instructor=self.instructor,
            status="published",
        )
        Enrollment.objects.create(student=self.stu_a, course=self.course, status="active")

    def test_student_instructor_messaging_and_cross_student_isolation(self):
        self.client.force_authenticate(user=self.stu_a)

        # Student cannot message another student or unassigned instructor
        self.assertEqual(
            self.client.post(
                "/api/v1/messages/",
                {"recipient_id": str(self.stu_b.id), "body": "Hey classmate"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/messages/",
                {"recipient_id": str(self.other_instructor.id), "body": "Hi"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Student CAN message instructor of enrolled course
        res_ok = self.client.post(
            "/api/v1/messages/",
            {
                "recipient_id": str(self.instructor.id),
                "course_id": str(self.course.id),
                "subject": "Question on Joins",
                "body": "Please explain LEFT JOIN.",
            },
            format="json",
        )
        self.assertEqual(res_ok.status_code, status.HTTP_201_CREATED)
        conv_id = res_ok.data["data"]["conversation"]

        # Other student is strictly blocked (403) from reading or posting in that conversation
        self.client.force_authenticate(user=self.stu_b)
        self.assertEqual(
            self.client.get(f"/api/v1/messages/conversations/{conv_id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/messages/",
                {"conversation_id": str(conv_id), "body": "Sneaking in"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
