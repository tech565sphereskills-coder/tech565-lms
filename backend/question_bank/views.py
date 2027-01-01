from rest_framework import generics, status
from rest_framework.views import APIView
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from .models import Question
from .serializers import QuestionApproveSerializer, QuestionFullSerializer
from .services import QuestionBankService


class QuestionListCreateView(generics.ListCreateAPIView):
    """Instructor/Admin-only reusable question bank endpoint with full filtering."""

    permission_classes = [IsInstructorOrAdmin]
    serializer_class = QuestionFullSerializer
    filterset_fields = [
        "course",
        "module",
        "topic",
        "difficulty",
        "question_type",
        "created_by",
        "approval_status",
        "is_ai_generated",
    ]
    search_fields = ["question_text", "topic_label", "learning_objective"]
    ordering_fields = ["created_at", "marks", "difficulty"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Question.objects.none()
        user = self.request.user
        qs = Question.objects.select_related(
            "course", "module", "topic", "created_by"
        ).prefetch_related("options", "test_cases")
        if user.role == "admin" or user.is_superuser:
            return qs
        return qs.filter(course__instructor=user)

    def create(self, request, *args, **kwargs):
        serializer = QuestionFullSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = QuestionBankService.create_question(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=QuestionFullSerializer(question).data,
            message="Question added to question bank.",
            status_code=status.HTTP_201_CREATED,
        )


class QuestionDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = QuestionFullSerializer
    queryset = Question.objects.select_related("course").prefetch_related(
        "options", "test_cases"
    )

    def get_object(self):
        obj = super().get_object()
        CurriculumService.assert_course_manage_permission(self.request.user, obj.course)
        return obj

    def update(self, request, *args, **kwargs):
        obj = self.get_object()
        serializer = QuestionFullSerializer(
            obj, data=request.data, partial=kwargs.get("partial", False)
        )
        serializer.is_valid(raise_exception=True)
        updated = QuestionBankService.update_question(
            obj, serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=QuestionFullSerializer(updated).data,
            message="Question updated successfully.",
        )

    def perform_destroy(self, instance):
        CurriculumService.assert_course_manage_permission(self.request.user, instance.course)
        instance.delete()


class QuestionApproveView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = QuestionApproveSerializer

    def post(self, request):
        serializer = QuestionApproveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = QuestionBankService.review_questions(
            question_ids=serializer.validated_data["question_ids"],
            decision=serializer.validated_data["decision"],
            actor=request.user,
            request=request,
        )
        return api_response(
            data=QuestionFullSerializer(updated, many=True).data,
            message=f"{len(updated)} question(s) {serializer.validated_data['decision']}.",
        )
