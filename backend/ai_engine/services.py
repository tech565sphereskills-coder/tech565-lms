import json
from django.conf import settings
from django.db import transaction
from django.utils import timezone
import openai
from rest_framework.exceptions import APIException, ValidationError
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from question_bank.models import Question, QuestionOption, QuestionTestCase
from .models import AIGenerationJob
from .schemas import (
    GeneratedBatchSchema,
    GeneratedQuestionSchema,
    TheoryGradeSuggestionSchema,
)


class AIIntegrationError(APIException):
    status_code = 503
    default_detail = "OpenAI API service is unavailable or not configured."
    default_code = "ai_service_unavailable"


class AIEngineService:
    @staticmethod
    def _get_openai_client() -> openai.OpenAI:
        api_key = getattr(settings, "OPENAI_API_KEY", "").strip()
        if not api_key:
            raise AIIntegrationError(
                "OPENAI_API_KEY environment variable is not configured."
            )
        return openai.OpenAI(api_key=api_key)

    @staticmethod
    def _build_curriculum_prompt(job: AIGenerationJob) -> str:
        course = job.course
        module_info = f"Module: {job.module.title}\n" if job.module else ""
        topic_info = f"Topic: {job.topic.title}\n" if job.topic else ""
        types_str = ", ".join(job.question_types or ["multiple_choice", "short_theory"])
        return (
            f"Generate exactly {job.number_of_questions} educational assessment questions "
            f"for TECH565 SPHERE SKILLS.\n"
            f"Course: {course.title}\n"
            f"{module_info}"
            f"{topic_info}"
            f"Focus Prompt: {job.topic_prompt}\n"
            f"Difficulty: {job.difficulty}\n"
            f"Allowed question_type values: {types_str}\n"
            f"Target Total Marks across all questions: {job.total_marks}\n\n"
            "Return strict JSON matching:\n"
            '{"questions": [{"question_text": str, "question_type": str, "difficulty": str, '
            '"options": [{"label": str, "is_correct": bool}], "expected_answer": str, '
            '"accepted_answers": [str], "explanation": str, "marks": int, '
            '"related_topic": str, "learning_objective": str, "expected_output": str, '
            '"grading_rubric": str, "code_snippet": str, "starter_code": str, '
            '"language": str, "test_cases": [{"name": str, "input_data": str, '
            '"expected_output": str, "is_hidden": bool, "marks_weight": int}]}]}'
        )

    @staticmethod
    def _save_validated_question(
        item: dict, job: AIGenerationJob, actor
    ) -> Question:
        options = item.get("options") or []
        test_cases = item.get("test_cases") or []
        q = Question.objects.create(
            course=job.course,
            module=job.module,
            topic=job.topic,
            topic_label=item.get("related_topic") or job.topic_prompt,
            created_by=actor,
            question_text=item["question_text"],
            question_type=item["question_type"],
            difficulty=item["difficulty"],
            marks=item["marks"],
            expected_answer=item.get("expected_answer", ""),
            accepted_answers=item.get("accepted_answers", []),
            explanation=item["explanation"],
            learning_objective=item.get("learning_objective", ""),
            grading_rubric=item.get("grading_rubric", ""),
            code_snippet=item.get("code_snippet", ""),
            starter_code=item.get("starter_code", ""),
            language=item.get("language") or job.course.default_language,
            expected_output=item.get("expected_output", ""),
            is_ai_generated=True,
            # Mandatory safety rule: AI-generated questions stay pending until approved.
            approval_status="pending",
        )
        for idx, opt in enumerate(options, start=1):
            QuestionOption.objects.create(
                question=q,
                label=opt["label"],
                is_correct=bool(opt.get("is_correct", False)),
                order=idx,
            )
        for tc in test_cases:
            QuestionTestCase.objects.create(
                question=q,
                name=tc["name"],
                input_data=tc.get("input_data", ""),
                expected_output=tc["expected_output"],
                is_hidden=bool(tc.get("is_hidden", False)),
                marks_weight=tc.get("marks_weight", 1),
            )
        return q

    @staticmethod
    def execute_generation_job(job_id) -> AIGenerationJob:
        job = AIGenerationJob.objects.select_related(
            "course", "module", "topic", "requested_by"
        ).get(pk=job_id)
        job.status = "running"
        job.save(update_fields=["status", "updated_at"])

        try:
            client = AIEngineService._get_openai_client()
            prompt = AIEngineService._build_curriculum_prompt(job)
            completion = client.chat.completions.create(
                model=job.model_name or getattr(settings, "OPENAI_MODEL", "gpt-4o-mini"),
                response_format={"type": "json_object"},
                temperature=0.3,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a senior curriculum engineer at TECH565 SPHERE SKILLS. "
                            "Always respond with valid JSON matching the requested schema."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
            )
            content = completion.choices[0].message.content or "{}"
            parsed = json.loads(content)
            schema = GeneratedBatchSchema(data=parsed)
            schema.is_valid(raise_exception=True)

            created_ids = []
            with transaction.atomic():
                for item in schema.validated_data["questions"]:
                    q = AIEngineService._save_validated_question(
                        item, job, actor=job.requested_by
                    )
                    created_ids.append(str(q.id))

                job.raw_response = parsed
                job.generated_question_ids = created_ids
                job.status = "completed"
                job.completed_at = timezone.now()
                job.error_message = ""
                job.save()

            AuditService.log(
                action="AI_QUESTIONS_GENERATED",
                actor=job.requested_by,
                target_type="AIGenerationJob",
                target_id=str(job.id),
                metadata={"count": len(created_ids), "course": str(job.course_id)},
            )
        except Exception as exc:
            job.status = "failed"
            job.error_message = str(exc)
            job.save(update_fields=["status", "error_message", "updated_at"])
        return job

    @staticmethod
    @transaction.atomic
    def regenerate_single_question(question: Question, actor, request=None) -> Question:
        CurriculumService.assert_course_manage_permission(actor, question.course)
        client = AIEngineService._get_openai_client()
        prompt = (
            f"Regenerate 1 improved replacement question for TECH565 SPHERE SKILLS.\n"
            f"Course: {question.course.title}\n"
            f"Question Type: {question.question_type}\n"
            f"Difficulty: {question.difficulty}\n"
            f"Topic: {question.topic_label}\n"
            f"Marks: {question.marks}\n"
            "Return strict JSON with the single question object matching: "
            '{"question_text": str, "question_type": str, "difficulty": str, '
            '"options": [{"label": str, "is_correct": bool}], "expected_answer": str, '
            '"explanation": str, "marks": int, "related_topic": str, '
            '"learning_objective": str, "grading_rubric": str, '
            '"test_cases": [{"name": str, "input_data": str, "expected_output": str, "is_hidden": bool, "marks_weight": int}]}'
        )
        completion = client.chat.completions.create(
            model=getattr(settings, "OPENAI_MODEL", "gpt-4o-mini"),
            response_format={"type": "json_object"},
            temperature=0.4,
            messages=[{"role": "user", "content": prompt}],
        )
        parsed = json.loads(completion.choices[0].message.content or "{}")
        schema = GeneratedQuestionSchema(data=parsed)
        schema.is_valid(raise_exception=True)
        item = schema.validated_data

        question.question_text = item["question_text"]
        question.expected_answer = item.get("expected_answer", "")
        question.explanation = item["explanation"]
        question.grading_rubric = item.get("grading_rubric", "")
        question.learning_objective = item.get("learning_objective", "")
        question.is_ai_generated = True
        # Reset to pending so regenerated question must be reviewed again.
        question.approval_status = "pending"
        question.approved_by = None
        question.approved_at = None
        question.save()

        if "options" in item:
            question.options.all().delete()
            for idx, opt in enumerate(item["options"], start=1):
                QuestionOption.objects.create(
                    question=question,
                    label=opt["label"],
                    is_correct=bool(opt.get("is_correct", False)),
                    order=idx,
                )
        if "test_cases" in item:
            question.test_cases.all().delete()
            for tc in item["test_cases"]:
                QuestionTestCase.objects.create(question=question, **tc)

        AuditService.log(
            action="AI_QUESTION_REGENERATED",
            actor=actor,
            target_type="Question",
            target_id=str(question.id),
            request=request,
        )
        return question

    @staticmethod
    def suggest_theory_grade(question: Question, student_answer: str, actor) -> dict:
        CurriculumService.assert_course_manage_permission(actor, question.course)
        client = AIEngineService._get_openai_client()
        prompt = (
            f"Evaluate the following student response against the marking rubric.\n"
            f"Question ({question.marks} marks): {question.question_text}\n"
            f"Expected Answer: {question.expected_answer}\n"
            f"Approved Marking Rubric: {question.grading_rubric or 'Evaluate accuracy, understanding, relevance, completeness.'}\n"
            f"Student Answer: {student_answer}\n\n"
            'Return strict JSON: {"suggested_marks": int, "accuracy_score": int, '
            '"understanding_score": int, "relevance_score": int, "completeness_score": int, '
            '"explanation": str, "improvement_areas": [str]}'
        )
        completion = client.chat.completions.create(
            model=getattr(settings, "OPENAI_MODEL", "gpt-4o-mini"),
            response_format={"type": "json_object"},
            temperature=0.1,
            messages=[{"role": "user", "content": prompt}],
        )
        parsed = json.loads(completion.choices[0].message.content or "{}")
        schema = TheoryGradeSuggestionSchema(data=parsed)
        schema.is_valid(raise_exception=True)
        out = schema.validated_data
        if out["suggested_marks"] > question.marks:
            raise ValidationError(
                {"suggested_marks": "AI suggested marks exceed question maximum marks."}
            )
        return {
            **out,
            "max_marks": question.marks,
            "is_ai_suggestion": True,
            "requires_instructor_review": True,
        }
