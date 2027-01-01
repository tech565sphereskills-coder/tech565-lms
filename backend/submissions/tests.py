from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from assignments.models import Assignment, AssignmentQuestionLink
from categories.models import CourseCategory
from courses.models import Course
from enrollments.models import Enrollment
from question_bank.models import Question, QuestionOption
from submissions.models import AssignmentAttempt, Submission
from submissions.tasks import auto_submit_expired_attempts_task


class TimedAssignmentAndAutosaveTests(APITestCase):
    def setUp(self):
        self.student_a = User.objects.create_user(
            email="stuA.t@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )
        self.student_b = User.objects.create_user(
            email="stuB.t@tech565.edu",
            password="StudPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course = Course.objects.create(
            title="Python",
            slug="python-timed",
            short_description="Python course",
            description="Python",
            category=cat,
            status="published",
        )
        Enrollment.objects.create(student=self.student_a, course=self.course, status="active")
        Enrollment.objects.create(student=self.student_b, course=self.course, status="active")

        self.q1 = Question.objects.create(
            course=self.course,
            question_text="What is 2 ** 3 in Python?",
            question_type="multiple_choice",
            marks=10,
            expected_answer="8",
            approval_status="approved",
        )
        self.opt_8 = QuestionOption.objects.create(
            question=self.q1, label="8", is_correct=True, order=1
        )
        self.opt_6 = QuestionOption.objects.create(
            question=self.q1, label="6", is_correct=False, order=2
        )
        self.q2 = Question.objects.create(
            course=self.course,
            question_text="Implement double(x).",
            question_type="practical_programming",
            marks=20,
            starter_code="def double(x):\n    pass\n",
            expected_answer="def double(x): return x * 2",
            approval_status="approved",
        )
        self.assignment = Assignment.objects.create(
            title="Timed Python Assessment",
            course=self.course,
            duration_minutes=30,
            total_marks=30,
            maximum_attempts=1,
            publication_status="published",
        )
        AssignmentQuestionLink.objects.create(assignment=self.assignment, question=self.q1, order=1)
        AssignmentQuestionLink.objects.create(assignment=self.assignment, question=self.q2, order=2)

    def _login(self, email: str):
        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": "StudPassword123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['data']['access']}")

    def test_server_timer_autosave_recovery_isolation_and_idempotent_submit(self):
        self._login(self.student_a.email)
        start1 = self.client.post(f"/api/v1/assignments/{self.assignment.id}/start/")
        self.assertEqual(start1.status_code, status.HTTP_200_OK)
        attempt_id = start1.data["data"]["id"]
        expires_at_1 = start1.data["data"]["expires_at"]
        self.assertGreater(start1.data["data"]["remaining_seconds"], 1700)

        # Re-starting / refreshing resumes same attempt without resetting expires_at
        start2 = self.client.post(f"/api/v1/assignments/{self.assignment.id}/start/")
        self.assertEqual(start2.data["data"]["id"], attempt_id)
        self.assertEqual(start2.data["data"]["expires_at"], expires_at_1)

        # Autosave MCQ option + code
        save_1 = self.client.post(
            f"/api/v1/assignments/attempts/{attempt_id}/save-answer/",
            {"question": str(self.q1.id), "selected_option_id": str(self.opt_8.id)},
            format="json",
        )
        self.assertEqual(save_1.status_code, status.HTTP_200_OK)
        save_2 = self.client.post(
            f"/api/v1/assignments/attempts/{attempt_id}/save-answer/",
            {
                "question": str(self.q2.id),
                "code_submission": "def double(x):\n    return x * 2\n",
            },
            format="json",
        )
        self.assertEqual(save_2.status_code, status.HTTP_200_OK)

        # Recover saved answers after page reload
        attempts_res = self.client.get(f"/api/v1/assignments/{self.assignment.id}/attempts/")
        self.assertEqual(len(attempts_res.data["results"][0]["saved_answers"]), 2)

        # Cross-student isolation: Student B cannot save or submit Student A's attempt
        self._login(self.student_b.email)
        self.assertEqual(
            self.client.post(
                f"/api/v1/assignments/attempts/{attempt_id}/save-answer/",
                {"question": str(self.q1.id), "selected_option_id": str(self.opt_6.id)},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(f"/api/v1/assignments/attempts/{attempt_id}/submit/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Manual submit & idempotency guard (duplicate POST creates only 1 Submission)
        self._login(self.student_a.email)
        sub1 = self.client.post(f"/api/v1/assignments/attempts/{attempt_id}/submit/")
        self.assertEqual(sub1.status_code, status.HTTP_200_OK)
        sub2 = self.client.post(f"/api/v1/assignments/attempts/{attempt_id}/submit/")
        self.assertEqual(sub2.status_code, status.HTTP_200_OK)
        self.assertEqual(sub1.data["data"]["id"], sub2.data["data"]["id"])
        self.assertEqual(Submission.objects.filter(attempt_id=attempt_id).count(), 1)

        # Exceeding maximum_attempts rejected
        over_limit = self.client.post(f"/api/v1/assignments/{self.assignment.id}/start/")
        self.assertEqual(over_limit.status_code, status.HTTP_400_BAD_REQUEST)

    def test_expired_attempt_blocks_late_autosave_and_auto_submits_with_saved_answers(self):
        self._login(self.student_a.email)
        start = self.client.post(f"/api/v1/assignments/{self.assignment.id}/start/")
        attempt_id = start.data["data"]["id"]

        self.client.post(
            f"/api/v1/assignments/attempts/{attempt_id}/save-answer/",
            {"question": str(self.q1.id), "selected_option_id": str(self.opt_8.id)},
            format="json",
        )

        # Simulate server timer expiration in the past
        AssignmentAttempt.objects.filter(pk=attempt_id).update(
            expires_at=timezone.now() - timedelta(minutes=1)
        )

        late_save = self.client.post(
            f"/api/v1/assignments/attempts/{attempt_id}/save-answer/",
            {"question": str(self.q2.id), "code_submission": "late tamper attempt"},
            format="json",
        )
        self.assertEqual(late_save.status_code, status.HTTP_400_BAD_REQUEST)

        attempt = AssignmentAttempt.objects.get(pk=attempt_id)
        self.assertEqual(attempt.status, "auto_submitted")
        self.assertTrue(attempt.is_auto_submitted)
        self.assertEqual(attempt.answers.count(), 1)
        self.assertEqual(Submission.objects.filter(attempt=attempt, submission_type="auto_expired").count(), 1)

    def test_celery_sweep_auto_submits_expired_attempts(self):
        self._login(self.student_b.email)
        start = self.client.post(f"/api/v1/assignments/{self.assignment.id}/start/")
        attempt_id = start.data["data"]["id"]
        AssignmentAttempt.objects.filter(pk=attempt_id).update(
            expires_at=timezone.now() - timedelta(seconds=10)
        )
        swept = auto_submit_expired_attempts_task()
        self.assertEqual(swept, 1)
        attempt = AssignmentAttempt.objects.get(pk=attempt_id)
        self.assertEqual(attempt.status, "auto_submitted")
