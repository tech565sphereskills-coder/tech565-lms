from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from .models import Examination, ExaminationAttempt, ExaminationResult
from .serializers import (
    ExaminationAttemptSerializer,
    ExaminationResultSummarySerializer,
    ExaminationReviewSerializer,
    ExaminationSerializer,
    SaveExamAnswerRequestSerializer,
)
from .services import ExaminationService


def _assert_exam_attempt_access(user, attempt: ExaminationAttempt) -> None:
    if user.role == "admin" or user.is_superuser:
        return
    if user.role == "instructor":
        if attempt.examination.course.instructor_id == user.id:
            return
        raise PermissionDenied("Not assigned to this course.")
    if attempt.student_id != user.id:
        raise PermissionDenied("You cannot access another student's examination attempt.")


class ExaminationListCreateView(generics.ListCreateAPIView):
    serializer_class = ExaminationSerializer
    filterset_fields = ["course", "publication_status"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructorOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Examination.objects.none()
        user = self.request.user
        qs = Examination.objects.select_related("course").all()
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(course__instructor=user)
        enrolled_ids = Enrollment.objects.filter(
            student=user,
            status__in=("approved", "active", "completed"),
        ).values_list("course_id", flat=True)
        return qs.filter(course_id__in=enrolled_ids, publication_status="published")

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        CurriculumService.assert_course_manage_permission(
            request.user, serializer.validated_data["course"]
        )
        exam = serializer.save(created_by=request.user)
        return api_response(
            data=ExaminationSerializer(exam, context={"request": request}).data,
            message="Examination created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class ExaminationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExaminationSerializer
    queryset = Examination.objects.select_related("course").all()

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [permissions.IsAuthenticated()]
        return [IsInstructorOrAdmin()]

    def perform_update(self, serializer):
        CurriculumService.assert_course_manage_permission(
            self.request.user, self.get_object().course
        )
        serializer.save()


class StartExaminationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ExaminationAttemptSerializer

    def post(self, request, pk):
        exam = get_object_or_404(Examination.objects.select_related("course"), pk=pk)
        attempt = ExaminationService.start_exam_attempt(
            request.user, exam, request=request
        )
        return api_response(
            data=ExaminationAttemptSerializer(attempt).data,
            message="Final examination attempt started.",
        )


class SaveExamAnswerView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SaveExamAnswerRequestSerializer

    def post(self, request, pk):
        attempt = get_object_or_404(
            ExaminationAttempt.objects.select_related("examination"), pk=pk
        )
        ser = SaveExamAnswerRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        updated = ExaminationService.save_exam_answer(
            attempt=attempt,
            student=request.user,
            question_id=d["question"],
            selected_option_id=d.get("selected_option_id"),
            answer_text=d.get("answer_text", ""),
            code_submission=d.get("code_submission", ""),
            request=request,
        )
        return api_response(
            data={"saved_questions": len(updated.saved_answers or {})},
            message="Examination answer autosaved.",
        )


class SubmitExaminationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ExaminationResultSummarySerializer

    def post(self, request, pk):
        attempt = get_object_or_404(
            ExaminationAttempt.objects.select_related("examination__course"), pk=pk
        )
        result = ExaminationService.submit_and_evaluate(
            attempt, student=request.user, auto=False, request=request
        )
        return api_response(
            data=ExaminationResultSummarySerializer(result).data,
            message="Examination submitted and evaluated.",
        )


class ExaminationResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ExaminationResultSummarySerializer

    def get(self, request, pk):
        attempt = get_object_or_404(
            ExaminationAttempt.objects.select_related("examination__course"), pk=pk
        )
        _assert_exam_attempt_access(request.user, attempt)
        result = getattr(attempt, "result_record", None)
        if not result:
            raise PermissionDenied("Examination has not been submitted yet.")
        return api_response(data=ExaminationResultSummarySerializer(result).data)


class ExaminationReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ExaminationReviewSerializer

    def get(self, request, pk):
        attempt = get_object_or_404(
            ExaminationAttempt.objects.select_related("examination__course"), pk=pk
        )
        _assert_exam_attempt_access(request.user, attempt)
        result = getattr(attempt, "result_record", None)
        if not result:
            raise PermissionDenied("Examination has not been submitted yet.")
        if request.user.role == "student" and not result.review_released:
            raise PermissionDenied("Examination review has not been released yet.")
        return api_response(data=ExaminationReviewSerializer(result).data)


class AdminExaminationListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = ExaminationSerializer
    queryset = Examination.objects.select_related("course").all()
