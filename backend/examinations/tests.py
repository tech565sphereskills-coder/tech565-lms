from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from assignments.models import Assignment, AssignmentQuestionLink
from categories.models import CourseCategory
from courses.models import Course
from curriculum.models import Module, Topic
from enrollments.models import Enrollment
from examinations.models import Examination, ExaminationAttempt
from examinations.tasks import auto_submit_expired_exam_attempts_task
from lessons.models import Lesson
from question_bank.models import Question, QuestionOption
from submissions.models import AssignmentAttempt


class FinalExaminationAndReportTests(APITestCase):
    def setUp(self):
        self.instructor = User.objects.create_user(
            email="inst.ex@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.student_a = User.objects.create_user(
            email="stuA.ex@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )
        self.student_b = User.objects.create_user(
            email="stuB.ex@tech565.edu",
            password="StudPassword123!",
            first_name="Tunde",
            last_name="Adeyemi",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course = Course.objects.create(
            title="Python Engineering",
            slug="python-ex",
            short_description="Python track",
            description="Complete Python track",
            category=cat,
            instructor=self.instructor,
            status="published",
        )
        mod = Module.objects.create(course=self.course, title="Core", order=1)
        topic = Topic.objects.create(module=mod, title="Syntax", order=1)
        self.lesson = Lesson.objects.create(
            topic=topic, title="Lesson 1", display_order=1, publication_status="published"
        )
        self.enr_a = Enrollment.objects.create(
            student=self.student_a,
            course=self.course,
            status="active",
            progress_percentage=50,  # Incomplete at first
        )
        Enrollment.objects.create(
            student=self.student_b,
            course=self.course,
            status="completed",
            progress_percentage=100,
        )

        self.q_var = Question.objects.create(
            course=self.course,
            question_text="Are Python variable names case-sensitive?",
            question_type="true_false",
            topic_label="Variables",
            marks=10,
            explanation="Yes, Python identifiers are case-sensitive.",
            approval_status="approved",
        )
        self.opt_var_true = QuestionOption.objects.create(
            question=self.q_var, label="True", is_correct=True, order=1
        )
        self.opt_var_false = QuestionOption.objects.create(
            question=self.q_var, label="False", is_correct=False, order=2
        )

        self.q_exc = Question.objects.create(
            course=self.course,
            question_text="Which block handles raised exceptions?",
            question_type="multiple_choice",
            topic_label="Exception Handling",
            marks=10,
            explanation="except catches raised exceptions.",
            approval_status="approved",
        )
        self.opt_exc_right = QuestionOption.objects.create(
            question=self.q_exc, label="except", is_correct=True, order=1
        )
        self.opt_exc_wrong = QuestionOption.objects.create(
            question=self.q_exc, label="catch", is_correct=False, order=2
        )

        self.req_assignment = Assignment.objects.create(
            title="Module 1 Mandatory Lab",
            course=self.course,
            publication_status="published",
            pass_mark=50,
        )
        AssignmentQuestionLink.objects.create(
            assignment=self.req_assignment, question=self.q_var, order=1
        )

        self.exam = Examination.objects.create(
            course=self.course,
            title="Python Certification Final Exam",
            total_questions=2,
            duration_minutes=60,
            pass_mark_percentage=50,
            attempt_limit=1,
            min_lesson_completion_percentage=100,
            require_published_assignments_passed=True,
            question_type_distribution={"true_false": 1, "multiple_choice": 1},
            publication_status="published",
            created_by=self.instructor,
        )

    def _login(self, email: str, password: str = "StudPassword123!"):
        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['data']['access']}")

    def test_eligibility_gate_randomization_topic_report_and_attempt_limit(self):
        self._login(self.student_a.email)

        # Ineligible: 50% lesson completion + assignment not passed
        list_res = self.client.get("/api/v1/examinations/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertFalse(list_res.data["results"][0]["eligible"])
        self.assertEqual(
            self.client.post(f"/api/v1/examinations/{self.exam.id}/start/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Complete lessons AND record passed required assignment
        self.client.post(f"/api/v1/lessons/{self.lesson.id}/complete/")
        AssignmentAttempt.objects.create(
            student=self.student_a,
            assignment=self.req_assignment,
            attempt_number=1,
            started_at=timezone.now(),
            expires_at=timezone.now() + timedelta(minutes=10),
            status="graded",
            passed=True,
        )

        list_ok = self.client.get("/api/v1/examinations/")
        self.assertTrue(list_ok.data["results"][0]["eligible"])

        # Start exam -> gets both questions sanitized without expected_answer/is_correct
        start = self.client.post(f"/api/v1/examinations/{self.exam.id}/start/")
        self.assertEqual(start.status_code, status.HTTP_200_OK)
        att_id = start.data["data"]["id"]
        self.assertEqual(len(start.data["data"]["questions"]), 2)
        for q in start.data["data"]["questions"]:
            self.assertNotIn("expected_answer", q)

        # Answer Variables correctly, Exception Handling incorrectly -> 50% score, Pass, Revision rec for Exception Handling
        self.client.post(
            f"/api/v1/examinations/attempts/{att_id}/save-answer/",
            {"question": str(self.q_var.id), "selected_option_id": str(self.opt_var_true.id)},
            format="json",
        )
        self.client.post(
            f"/api/v1/examinations/attempts/{att_id}/save-answer/",
            {"question": str(self.q_exc.id), "selected_option_id": str(self.opt_exc_wrong.id)},
            format="json",
        )
        sub_res = self.client.post(f"/api/v1/examinations/attempts/{att_id}/submit/")
        self.assertEqual(sub_res.status_code, status.HTTP_200_OK)
        self.assertEqual(float(sub_res.data["data"]["percentage"]), 50.0)
        self.assertTrue(sub_res.data["data"]["passed"])
        self.assertEqual(len(sub_res.data["data"]["topic_performance"]), 2)
        self.assertTrue(
            any("Exception Handling" in rec for rec in sub_res.data["data"]["revision_recommendations"])
        )

        # Detailed review available for Student A, blocked for Student B
        rev_a = self.client.get(f"/api/v1/examinations/attempts/{att_id}/review/")
        self.assertEqual(rev_a.status_code, status.HTTP_200_OK)
        self.assertEqual(len(rev_a.data["data"]["question_explanations"]), 2)

        # Second attempt blocked by attempt_limit=1
        self.assertEqual(
            self.client.post(f"/api/v1/examinations/{self.exam.id}/start/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self._login(self.student_b.email)
        self.assertEqual(
            self.client.get(f"/api/v1/examinations/attempts/{att_id}/review/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_celery_exam_expiry_sweep(self):
        AssignmentAttempt.objects.create(
            student=self.student_b,
            assignment=self.req_assignment,
            attempt_number=1,
            started_at=timezone.now(),
            expires_at=timezone.now() + timedelta(minutes=10),
            status="graded",
            passed=True,
        )
        self._login(self.student_b.email)
        start = self.client.post(f"/api/v1/examinations/{self.exam.id}/start/")
        att_id = start.data["data"]["id"]
        ExaminationAttempt.objects.filter(pk=att_id).update(
            expires_at=timezone.now() - timedelta(seconds=5)
        )
        self.assertEqual(auto_submit_expired_exam_attempts_task(), 1)
        att = ExaminationAttempt.objects.get(pk=att_id)
        self.assertEqual(att.status, "auto_submitted")
        self.assertTrue(hasattr(att, "result_record"))
