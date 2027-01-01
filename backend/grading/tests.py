from io import BytesIO
import json
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from assignments.models import Assignment, AssignmentQuestionLink
from audit_logs.models import AuditLog
from categories.models import CourseCategory
from courses.models import Course
from enrollments.models import Enrollment
from grading.models import Grade
from question_bank.models import Question, QuestionOption, QuestionTestCase


class _FakeHTTPResponse:
    def __init__(self, data: dict):
        self._raw = json.dumps(data).encode("utf-8")

    def read(self):
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        return False


class AutomaticGradingAndSandboxTests(APITestCase):
    def setUp(self):
        self.instructor = User.objects.create_user(
            email="inst.g@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.student = User.objects.create_user(
            email="stu.g@tech565.edu",
            password="StudPassword123!",
            first_name="Chiamaka",
            last_name="Okafor",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course = Course.objects.create(
            title="Python",
            slug="python-grad",
            short_description="Python engineering",
            description="Complete Python track",
            category=cat,
            instructor=self.instructor,
            status="published",
            default_language="python",
        )
        Enrollment.objects.create(student=self.student, course=self.course, status="active")

        self.q_mcq = Question.objects.create(
            course=self.course,
            question_text="What keyword defines a function in Python?",
            question_type="multiple_choice",
            marks=10,
            explanation="def defines a function.",
            topic_label="Functions",
            approval_status="approved",
        )
        self.opt_def = QuestionOption.objects.create(
            question=self.q_mcq, label="def", is_correct=True, order=1
        )
        self.opt_fn = QuestionOption.objects.create(
            question=self.q_mcq, label="function", is_correct=False, order=2
        )

        self.q_gap = Question.objects.create(
            course=self.course,
            question_text="Fill in the immutable sequence type: _____",
            question_type="fill_in_gap",
            marks=10,
            expected_answer="tuple",
            accepted_answers=["tuple", "tuples"],
            explanation="Tuples are immutable sequences.",
            topic_label="Collections",
            approval_status="approved",
        )

        self.q_code = Question.objects.create(
            course=self.course,
            question_text="Implement add(a, b).",
            question_type="practical_programming",
            marks=20,
            language="python",
            topic_label="Functions",
            approval_status="approved",
        )
        QuestionTestCase.objects.create(
            question=self.q_code,
            name="Basic add",
            input_data="2,3",
            expected_output="5",
            marks_weight=1,
        )
        QuestionTestCase.objects.create(
            question=self.q_code,
            name="Negative add",
            input_data="-2,5",
            expected_output="3",
            is_hidden=True,
            marks_weight=1,
        )

        self.q_theory = Question.objects.create(
            course=self.course,
            question_text="Explain why immutable types are hashable.",
            question_type="short_theory",
            marks=10,
            expected_answer="Hash consistency requires immutability across lifetime.",
            grading_rubric="Award marks for hash stability explanation.",
            topic_label="Data Types",
            approval_status="approved",
        )

    def _login(self, email: str, password: str):
        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['data']['access']}")

    def test_objective_questions_grade_and_release_automatically(self):
        asg = Assignment.objects.create(
            title="Objective Quiz",
            course=self.course,
            duration_minutes=15,
            total_marks=20,
            pass_mark=50,
            publication_status="published",
        )
        AssignmentQuestionLink.objects.create(assignment=asg, question=self.q_mcq, order=1)
        AssignmentQuestionLink.objects.create(assignment=asg, question=self.q_gap, order=2)

        self._login(self.student.email, "StudPassword123!")
        start = self.client.post(f"/api/v1/assignments/{asg.id}/start/")
        att_id = start.data["data"]["id"]

        # Review blocked while still in progress
        self.assertEqual(
            self.client.get(f"/api/v1/assignments/attempts/{att_id}/review/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.post(
            f"/api/v1/assignments/attempts/{att_id}/save-answer/",
            {"question": str(self.q_mcq.id), "selected_option_id": str(self.opt_def.id)},
            format="json",
        )
        self.client.post(
            f"/api/v1/assignments/attempts/{att_id}/save-answer/",
            {"question": str(self.q_gap.id), "answer_text": "  TUPLES  "},
            format="json",
        )
        self.client.post(f"/api/v1/assignments/attempts/{att_id}/submit/")

        res_view = self.client.get(f"/api/v1/assignments/attempts/{att_id}/result/")
        self.assertEqual(res_view.status_code, status.HTTP_200_OK)
        self.assertEqual(float(res_view.data["data"]["marks_obtained"]), 20.0)
        self.assertTrue(res_view.data["data"]["passed"])
        self.assertTrue(res_view.data["data"]["review_released"])

        rev_view = self.client.get(f"/api/v1/assignments/attempts/{att_id}/review/")
        self.assertEqual(rev_view.status_code, status.HTTP_200_OK)
        self.assertEqual(rev_view.data["data"]["questions"][0]["expected_answer"], "def")

    @override_settings(CODE_SANDBOX_URL="http://sandbox.internal/run", OPENAI_API_KEY="sk-test")
    @patch("grading.sandbox.urllib.request.urlopen")
    @patch("ai_engine.services.openai.OpenAI")
    def test_sandbox_test_cases_ai_theory_review_gate_and_instructor_override(
        self, mock_openai, mock_urlopen
    ):
        # Sandbox passes 1 of 2 test cases (50% of 20 marks = 10 marks)
        mock_urlopen.return_value = _FakeHTTPResponse(
            {
                "status": "completed",
                "stderr": "",
                "results": [
                    {"name": "Basic add", "passed": True, "stdout": "5", "expected_output": "5", "marks_weight": 1},
                    {"name": "Negative add", "passed": False, "stdout": "0", "expected_output": "3", "marks_weight": 1},
                ],
            }
        )
        mock_client = MagicMock()
        mock_client.chat.completions.create.return_value = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(
                        content=json.dumps(
                            {
                                "suggested_marks": 7,
                                "accuracy_score": 8,
                                "understanding_score": 7,
                                "relevance_score": 8,
                                "completeness_score": 6,
                                "explanation": "Good start; mention hash stability.",
                                "improvement_areas": ["Explain dict key invariants"],
                            }
                        )
                    )
                )
            ]
        )
        mock_openai.return_value = mock_client

        asg = Assignment.objects.create(
            title="Code + Theory Assignment",
            course=self.course,
            duration_minutes=45,
            total_marks=30,
            pass_mark=60,
            publication_status="published",
        )
        AssignmentQuestionLink.objects.create(assignment=asg, question=self.q_code, order=1)
        AssignmentQuestionLink.objects.create(assignment=asg, question=self.q_theory, order=2)

        self._login(self.student.email, "StudPassword123!")
        start = self.client.post(f"/api/v1/assignments/{asg.id}/start/")
        att_id = start.data["data"]["id"]

        self.client.post(
            f"/api/v1/assignments/attempts/{att_id}/save-answer/",
            {"question": str(self.q_code.id), "code_submission": "def add(a,b): return 5 if a > 0 else 0"},
            format="json",
        )
        self.client.post(
            f"/api/v1/assignments/attempts/{att_id}/save-answer/",
            {"question": str(self.q_theory.id), "answer_text": "Immutable objects do not mutate keys."},
            format="json",
        )
        sub_res = self.client.post(f"/api/v1/assignments/attempts/{att_id}/submit/")
        sub_id = sub_res.data["data"]["id"]

        # Student cannot call grade endpoint
        self.assertEqual(
            self.client.post(f"/api/v1/submissions/{sub_id}/grade/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Instructor runs grading -> sandbox scores 10/20 + AI suggests 7/10; held for review!
        self._login(self.instructor.email, "InstPassword123!")
        graded = self.client.post(
            f"/api/v1/submissions/{sub_id}/grade/",
            {"release_review": False},
            format="json",
        )
        self.assertEqual(graded.status_code, status.HTTP_200_OK)
        grade_id = graded.data["data"]["id"]
        self.assertEqual(float(graded.data["data"]["marks_obtained"]), 17.0)
        self.assertTrue(graded.data["data"]["requires_manual_review"])
        self.assertFalse(graded.data["data"]["review_released"])
        self.assertEqual(graded.data["data"]["questions"][0]["test_cases_passed"], 1)
        self.assertEqual(graded.data["data"]["questions"][0]["test_cases_failed"], 1)
        self.assertTrue(graded.data["data"]["questions"][1]["is_ai_suggested"])

        # Student still blocked from /review/ while review is unreleased
        self._login(self.student.email, "StudPassword123!")
        self.assertEqual(
            self.client.get(f"/api/v1/assignments/attempts/{att_id}/review/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Instructor overrides theory mark 7 -> 9 with reason and releases review
        self._login(self.instructor.email, "InstPassword123!")
        override = self.client.post(
            f"/api/v1/grading/grades/{grade_id}/override/",
            {
                "question": str(self.q_theory.id),
                "marks": 9,
                "reason": "Covered key hash invariance concisely.",
                "feedback": "Well explained.",
                "release_after": True,
            },
            format="json",
        )
        self.assertEqual(override.status_code, status.HTTP_200_OK)
        self.assertEqual(float(override.data["data"]["marks_obtained"]), 19.0)
        self.assertTrue(override.data["data"]["review_released"])
        self.assertTrue(AuditLog.objects.filter(action="GRADE_OVERRIDDEN", target_id=grade_id).exists())

        # Now student can view detailed review with code outputs & instructor feedback
        self._login(self.student.email, "StudPassword123!")
        rev_ok = self.client.get(f"/api/v1/assignments/attempts/{att_id}/review/")
        self.assertEqual(rev_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(rev_ok.data["data"]["questions"][1]["grading_method"], "manual_override")

    def test_sandbox_runner_executes_python_test_cases_with_isolation(self):
        from sandbox.app import run_code_against_cases

        student_code = "a, b = map(int, input().split())\nprint(a + b)\n"
        out = run_code_against_cases(
            language="python",
            source_code=student_code,
            test_cases=[
                {"name": "Case 1", "input_data": "2 3\n", "expected_output": "5", "marks_weight": 1},
                {"name": "Case 2", "input_data": "-4 9\n", "expected_output": "5", "marks_weight": 1},
            ],
            timeout=3,
        )
        self.assertTrue(out["available"])
        self.assertEqual(out["execution_status"], "completed")
        self.assertEqual(len(out["results"]), 2)
        self.assertTrue(all(r["passed"] for r in out["results"]))
