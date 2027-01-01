from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from assignments.models import Assignment
from core.responses import api_response
from .models import AssignmentAttempt, Submission
from .serializers import (
    AssignmentAttemptSerializer,
    SaveAnswerRequestSerializer,
    StudentAnswerSerializer,
    SubmissionSerializer,
    SubmitAttemptRequestSerializer,
)
from .services import SubmissionService


class StartAssignmentAttemptView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AssignmentAttemptSerializer

    def post(self, request, pk):
        assignment = get_object_or_404(Assignment.objects.select_related("course"), pk=pk)
        attempt = SubmissionService.start_attempt(
            request.user, assignment, request=request
        )
        return api_response(
            data=AssignmentAttemptSerializer(attempt).data,
            message="Assessment attempt active.",
            status_code=status.HTTP_200_OK,
        )


class AssignmentAttemptsListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AssignmentAttemptSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AssignmentAttempt.objects.none()
        return (
            AssignmentAttempt.objects.filter(
                student=self.request.user,
                assignment_id=self.kwargs["pk"],
            )
            .prefetch_related("answers")
            .order_by("-attempt_number")
        )


class SaveAnswerView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SaveAnswerRequestSerializer

    def post(self, request, pk):
        attempt = get_object_or_404(
            AssignmentAttempt.objects.select_related("assignment"), pk=pk
        )
        ser = SaveAnswerRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        answer = SubmissionService.save_answer(
            attempt=attempt,
            student=request.user,
            question_id=d["question"],
            selected_option_id=d.get("selected_option_id"),
            answer_text=d.get("answer_text", ""),
            code_submission=d.get("code_submission", ""),
            request=request,
        )
        return api_response(
            data=StudentAnswerSerializer(answer).data,
            message="Answer autosaved.",
        )


class SubmitAttemptView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SubmitAttemptRequestSerializer

    def post(self, request, pk):
        attempt = get_object_or_404(
            AssignmentAttempt.objects.select_related("assignment"), pk=pk
        )
        ser = SubmitAttemptRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        submission = SubmissionService.submit_attempt(
            attempt=attempt,
            student=request.user,
            auto=False,
            idempotency_key=ser.validated_data.get("idempotency_key", ""),
            request=request,
        )
        return api_response(
            data=SubmissionSerializer(submission).data,
            message="Assignment submitted successfully.",
        )


class SubmissionListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SubmissionSerializer
    filterset_fields = ["assignment", "status", "submission_type"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Submission.objects.none()
        user = self.request.user
        qs = Submission.objects.select_related(
            "attempt", "student", "assignment__course"
        ).all()
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(assignment__course__instructor=user)
        return qs.filter(student=user)
