from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.views import APIView
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from courses.models import Course
from curriculum.models import Module, Topic
from curriculum.services import CurriculumService
from question_bank.models import Question
from question_bank.serializers import QuestionFullSerializer
from .models import AIGenerationJob
from .serializers import (
    AIGenerateQuestionsRequestSerializer,
    AIGenerationJobSerializer,
    AITheoryGradeRequestSerializer,
    AITheoryGradeResponseSerializer,
)
from .services import AIEngineService, AIIntegrationError
from .tasks import run_question_generation_job_task


class GenerateQuestionsView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AIGenerateQuestionsRequestSerializer

    def post(self, request):
        if not getattr(settings, "OPENAI_API_KEY", "").strip():
            return api_response(
                success=False,
                message="OPENAI_API_KEY environment variable is not configured.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        ser = AIGenerateQuestionsRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data

        course = get_object_or_404(Course, pk=data["course"])
        CurriculumService.assert_course_manage_permission(request.user, course)

        module = (
            get_object_or_404(Module, pk=data["module"], course=course)
            if data.get("module")
            else None
        )
        topic = (
            get_object_or_404(Topic, pk=data["topic"], module__course=course)
            if data.get("topic")
            else None
        )

        job = AIGenerationJob.objects.create(
            requested_by=request.user,
            course=course,
            module=module,
            topic=topic,
            topic_prompt=data["topic_prompt"],
            difficulty=data["difficulty"],
            question_types=data["question_types"],
            number_of_questions=data["number_of_questions"],
            total_marks=data["total_marks"],
            model_name=getattr(settings, "OPENAI_MODEL", "gpt-4o-mini"),
        )
        async_result = run_question_generation_job_task.delay(str(job.id))
        job.refresh_from_db()
        if not job.celery_task_id and getattr(async_result, "id", None):
            job.celery_task_id = str(async_result.id)
            job.save(update_fields=["celery_task_id"])

        return api_response(
            data=AIGenerationJobSerializer(job).data,
            message="AI question generation job processed."
            if job.status == "completed"
            else f"AI question generation job status: {job.status}.",
            status_code=status.HTTP_202_ACCEPTED
            if job.status in ("queued", "running")
            else (
                status.HTTP_201_CREATED
                if job.status == "completed"
                else status.HTTP_422_UNPROCESSABLE_ENTITY
            ),
        )


class AIGenerationJobListView(generics.ListAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AIGenerationJobSerializer
    filterset_fields = ["course", "status", "difficulty"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AIGenerationJob.objects.none()
        user = self.request.user
        qs = AIGenerationJob.objects.select_related("course", "requested_by").all()
        if user.role == "admin" or user.is_superuser:
            return qs
        return qs.filter(requested_by=user)


class AIGenerationJobDetailView(generics.RetrieveAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AIGenerationJobSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AIGenerationJob.objects.none()
        user = self.request.user
        qs = AIGenerationJob.objects.select_related("course", "requested_by").all()
        if user.role == "admin" or user.is_superuser:
            return qs
        return qs.filter(requested_by=user)


class RegenerateQuestionView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = QuestionFullSerializer

    def post(self, request, pk):
        question = get_object_or_404(Question.objects.select_related("course"), pk=pk)
        updated = AIEngineService.regenerate_single_question(
            question, actor=request.user, request=request
        )
        return api_response(
            data=QuestionFullSerializer(updated).data,
            message="Question regenerated and queued for approval.",
        )


class AITheoryGradeView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AITheoryGradeRequestSerializer

    def post(self, request):
        ser = AITheoryGradeRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        question = get_object_or_404(
            Question.objects.select_related("course"), pk=ser.validated_data["question"]
        )
        suggestion = AIEngineService.suggest_theory_grade(
            question, ser.validated_data["student_answer"], actor=request.user
        )
        out = AITheoryGradeResponseSerializer(suggestion)
        return api_response(
            data=out.data,
            message="AI theory grade suggestion ready for instructor review.",
        )
