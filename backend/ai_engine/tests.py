import json
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from curriculum.models import Module, Topic
from question_bank.models import Question


def _mock_openai_response(payload: dict):
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(payload)))]
    )


class AIEngineValidationAndWorkflowTests(APITestCase):
    def setUp(self):
        self.instructor = User.objects.create_user(
            email="inst.ai@tech565.edu",
            password="InstPassword123!",
            first_name="Oludare",
            last_name="Micheal",
            role="instructor",
        )
        self.student = User.objects.create_user(
            email="stu.ai@tech565.edu",
            password="StudPassword123!",
            first_name="Ada",
            last_name="Obi",
            role="student",
        )
        cat = CourseCategory.objects.create(name="Programming", slug="programming")
        self.course = Course.objects.create(
            title="Python Programming",
            slug="python-ai",
            short_description="Python course",
            description="Complete Python course",
            category=cat,
            instructor=self.instructor,
            status="published",
            default_language="python",
        )
        self.module = Module.objects.create(
            course=self.course, title="Conditional Statements", order=1
        )
        self.topic = Topic.objects.create(
            module=self.module, title="if/elif/else", order=1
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

    @override_settings(OPENAI_API_KEY="")
    def test_missing_openai_key_fails_explicitly_without_fake_output(self):
        self._login(self.student.email, "StudPassword123!")
        self.assertEqual(
            self.client.post("/api/v1/ai/generate-questions/", {}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self._login(self.instructor.email, "InstPassword123!")
        res = self.client.post(
            "/api/v1/ai/generate-questions/",
            {
                "course": str(self.course.id),
                "topic_prompt": "Conditional Statements",
                "difficulty": "Beginner",
                "number_of_questions": 2,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(Question.objects.count(), 0)

    @override_settings(OPENAI_API_KEY="sk-test-key", CELERY_TASK_ALWAYS_EAGER=True)
    @patch("ai_engine.services.openai.OpenAI")
    def test_invalid_ai_schema_fails_job_and_saves_zero_questions(self, mock_openai):
        # Missing test_cases on practical_programming & no is_correct on MCQ
        mock_client = MagicMock()
        mock_client.chat.completions.create.return_value = _mock_openai_response(
            {
                "questions": [
                    {
                        "question_text": "Write even checker",
                        "question_type": "practical_programming",
                        "difficulty": "Beginner",
                        "explanation": "Use modulo",
                        "marks": 20,
                        "test_cases": [],
                    }
                ]
            }
        )
        mock_openai.return_value = mock_client

        self._login(self.instructor.email, "InstPassword123!")
        res = self.client.post(
            "/api/v1/ai/generate-questions/",
            {
                "course": str(self.course.id),
                "topic_prompt": "Conditionals",
                "number_of_questions": 1,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_422_UNPROCESSABLE_ENTITY)
        self.assertEqual(res.data["data"]["status"], "failed")
        self.assertEqual(Question.objects.count(), 0)

    @override_settings(OPENAI_API_KEY="sk-test-key", CELERY_TASK_ALWAYS_EAGER=True)
    @patch("ai_engine.services.openai.OpenAI")
    def test_valid_ai_generation_saves_pending_questions_and_supports_regenerate_and_theory_hint(
        self, mock_openai
    ):
        mock_client = MagicMock()
        mock_client.chat.completions.create.side_effect = [
            _mock_openai_response(
                {
                    "questions": [
                        {
                            "question_text": "What does 'elif' mean in Python?",
                            "question_type": "multiple_choice",
                            "difficulty": "Beginner",
                            "options": [
                                {"label": "else if", "is_correct": True},
                                {"label": "end if", "is_correct": False},
                            ],
                            "expected_answer": "else if",
                            "explanation": "elif chains mutually exclusive branches.",
                            "marks": 10,
                            "related_topic": "if/elif/else",
                            "learning_objective": "Explain conditional chaining.",
                        },
                        {
                            "question_text": "Explain why nested conditionals should stay shallow.",
                            "question_type": "short_theory",
                            "difficulty": "Beginner",
                            "expected_answer": "Deep nesting harms readability and testability; early returns flatten branches.",
                            "explanation": "Flat guards improve maintainability.",
                            "marks": 15,
                            "grading_rubric": "Award full marks for readability and guard-clause mention.",
                        },
                    ]
                }
            ),
            # Second call: regenerate MCQ
            _mock_openai_response(
                {
                    "question_text": "When is an elif clause evaluated in Python?",
                    "question_type": "multiple_choice",
                    "difficulty": "Beginner",
                    "options": [
                        {"label": "Only when preceding if/elif conditions are False", "is_correct": True},
                        {"label": "Always independently", "is_correct": False},
                    ],
                    "expected_answer": "Only when preceding if/elif conditions are False",
                    "explanation": "Python evaluates branches top-down and stops at the first truthy condition.",
                    "marks": 10,
                    "related_topic": "if/elif/else",
                    "learning_objective": "Trace branch short-circuiting.",
                }
            ),
            # Third call: AI theory grading suggestion
            _mock_openai_response(
                {
                    "suggested_marks": 13,
                    "accuracy_score": 9,
                    "understanding_score": 9,
                    "relevance_score": 10,
                    "completeness_score": 8,
                    "explanation": "Strong answer mentioning readability; could add guard-clause example.",
                    "improvement_areas": ["Add guard clause code example"],
                }
            ),
        ]
        mock_openai.return_value = mock_client

        self._login(self.instructor.email, "InstPassword123!")
        gen_res = self.client.post(
            "/api/v1/ai/generate-questions/",
            {
                "course": str(self.course.id),
                "module": str(self.module.id),
                "topic": str(self.topic.id),
                "topic_prompt": "Conditional Statements",
                "difficulty": "Beginner",
                "question_types": ["multiple_choice", "short_theory"],
                "number_of_questions": 2,
                "total_marks": 25,
            },
            format="json",
        )
        self.assertEqual(gen_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(gen_res.data["data"]["status"], "completed")
        q_ids = gen_res.data["data"]["generated_question_ids"]
        self.assertEqual(len(q_ids), 2)

        # Must be saved as pending approval (never auto-approved)
        self.assertEqual(Question.objects.filter(approval_status="pending", is_ai_generated=True).count(), 2)

        # Regenerate keeps question in pending status
        regen_res = self.client.post(f"/api/v1/ai/questions/{q_ids[0]}/regenerate/")
        self.assertEqual(regen_res.status_code, status.HTTP_200_OK)
        self.assertEqual(regen_res.data["data"]["approval_status"], "pending")
        self.assertIn("elif clause evaluated", regen_res.data["data"]["question_text"])

        # AI theory grading suggestion returns explicit instructor-review flags
        grade_res = self.client.post(
            "/api/v1/ai/grade-theory/",
            {
                "question": q_ids[1],
                "student_answer": "Deep nesting makes functions hard to read and maintain.",
            },
            format="json",
        )
        self.assertEqual(grade_res.status_code, status.HTTP_200_OK)
        self.assertTrue(grade_res.data["data"]["is_ai_suggestion"])
        self.assertTrue(grade_res.data["data"]["requires_instructor_review"])
        self.assertEqual(grade_res.data["data"]["suggested_marks"], 13)
