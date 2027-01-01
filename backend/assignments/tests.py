from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from curriculum.models import Module, Topic
from enrollments.models import Enrollment


class QuestionBankAndAssignmentsTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.p3@tech565.edu",
            password="AdminPassword123!",
            first_name="Micheal",
            last_name="Eze",
            role="admin",
            is_staff=True,
        )
        self.instructor = User.objects.create_user(
            email="inst.p3@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.enrolled_student = User.objects.create_user(
            email="stu.enrolled@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )
        self.outsider_student = User.objects.create_user(
            email="stu.outsider@tech565.edu",
            password="StudPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course = Course.objects.create(
            title="Python",
            slug="python-p3",
            short_description="Python engineering",
            description="Full Python program",
            category=cat,
            instructor=self.instructor,
            status="published",
        )
        self.module = Module.objects.create(
            course=self.course, title="Conditional Statements", order=1
        )
        self.topic = Topic.objects.create(
            module=self.module, title="if/elif/else", order=1
        )
        Enrollment.objects.create(
            student=self.enrolled_student,
            course=self.course,
            status="active",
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

    def test_question_bank_approval_gate_reuse_and_answer_key_redaction(self):
        # Students cannot access question bank
        self._login(self.enrolled_student.email, "StudPassword123!")
        self.assertEqual(
            self.client.get("/api/v1/questions/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Instructor creates a manual approved MCQ + an AI pending coding question
        self._login(self.instructor.email, "InstPassword123!")
        mcq_res = self.client.post(
            "/api/v1/questions/",
            {
                "course": str(self.course.id),
                "module": str(self.module.id),
                "topic": str(self.topic.id),
                "question_text": "Which keyword chains multiple conditional branches in Python?",
                "question_type": "multiple_choice",
                "difficulty": "Beginner",
                "marks": 10,
                "expected_answer": "elif",
                "explanation": "Python uses elif rather than else if.",
                "options": [
                    {"label": "elif", "is_correct": True, "order": 1},
                    {"label": "elseif", "is_correct": False, "order": 2},
                ],
            },
            format="json",
        )
        self.assertEqual(mcq_res.status_code, status.HTTP_201_CREATED)
        mcq_id = mcq_res.data["data"]["id"]

        ai_code_res = self.client.post(
            "/api/v1/questions/",
            {
                "course": str(self.course.id),
                "module": str(self.module.id),
                "topic": str(self.topic.id),
                "question_text": "Write a function classify(n) returning 'even' or 'odd'.",
                "question_type": "practical_programming",
                "difficulty": "Beginner",
                "marks": 20,
                "starter_code": "def classify(n):\n    pass\n",
                "language": "python",
                "expected_answer": "def classify(n): return 'even' if n % 2 == 0 else 'odd'",
                "is_ai_generated": True,
                "test_cases": [
                    {"name": "Public even", "input_data": "4", "expected_output": "even", "is_hidden": False},
                    {"name": "Hidden negative", "input_data": "-3", "expected_output": "odd", "is_hidden": True},
                ],
            },
            format="json",
        )
        self.assertEqual(ai_code_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ai_code_res.data["data"]["approval_status"], "pending")
        ai_q_id = ai_code_res.data["data"]["id"]

        # Instructor cannot set auto_publish_unreviewed_ai=True
        forbidden_auto = self.client.post(
            "/api/v1/assignments/",
            {
                "title": "Bypass AI Check",
                "course": str(self.course.id),
                "auto_publish_unreviewed_ai": True,
            },
            format="json",
        )
        self.assertEqual(forbidden_auto.status_code, status.HTTP_403_FORBIDDEN)

        # Create draft assignment & attach pending AI question -> publishing MUST FAIL
        asg_1 = self.client.post(
            "/api/v1/assignments/",
            {
                "title": "Conditionals Week 1 Lab",
                "course": str(self.course.id),
                "module": str(self.module.id),
                "topic": str(self.topic.id),
                "difficulty": "Beginner",
                "duration_minutes": 30,
                "total_marks": 30,
                "question_ids": [mcq_id, ai_q_id],
            },
            format="json",
        )
        self.assertEqual(asg_1.status_code, status.HTTP_201_CREATED)
        asg_1_id = asg_1.data["data"]["id"]

        pub_blocked = self.client.post(f"/api/v1/assignments/{asg_1_id}/publish/")
        self.assertEqual(pub_blocked.status_code, status.HTTP_400_BAD_REQUEST)

        # Approve pending AI question, then publish succeeds
        approve_res = self.client.post(
            "/api/v1/questions/approve/",
            {"question_ids": [ai_q_id], "decision": "approved"},
            format="json",
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)

        pub_ok = self.client.post(f"/api/v1/assignments/{asg_1_id}/publish/")
        self.assertEqual(pub_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_ok.data["data"]["publication_status"], "published")

        # Filter question bank by type & approval_status
        filtered_bank = self.client.get(
            f"/api/v1/questions/?course={self.course.id}&question_type=practical_programming&approval_status=approved"
        )
        self.assertEqual(filtered_bank.status_code, status.HTTP_200_OK)
        self.assertEqual(filtered_bank.data["count"], 1)

        # Reuse approved MCQ in a second assignment cleanly
        asg_2 = self.client.post(
            "/api/v1/assignments/",
            {
                "title": "Revision Quiz",
                "course": str(self.course.id),
                "question_ids": [mcq_id],
                "publication_status": "published",
            },
            format="json",
        )
        self.assertEqual(asg_2.status_code, status.HTTP_201_CREATED)

        # Enrolled student reads assignment: private expected_answer / is_correct / hidden tests stripped!
        self._login(self.enrolled_student.email, "StudPassword123!")
        stu_detail = self.client.get(f"/api/v1/assignments/{asg_1_id}/")
        self.assertEqual(stu_detail.status_code, status.HTTP_200_OK)
        questions_out = stu_detail.data["questions"]
        self.assertEqual(len(questions_out), 2)
        for q in questions_out:
            self.assertNotIn("expected_answer", q)
            self.assertNotIn("grading_rubric", q)
            for opt in q.get("options", []):
                self.assertNotIn("is_correct", opt)
        self.assertEqual(len(questions_out[1]["visible_test_cases"]), 1)

        # Unenrolled student gets 403 Forbidden
        self._login(self.outsider_student.email, "StudPassword123!")
        self.assertEqual(
            self.client.get(f"/api/v1/assignments/{asg_1_id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
