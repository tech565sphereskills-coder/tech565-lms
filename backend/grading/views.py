from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from submissions.models import AssignmentAttempt, Submission
from .models import Grade
from .serializers import (
    AttemptResultSummarySerializer,
    AttemptReviewSerializer,
    GradeSubmissionRequestSerializer,
    OverrideQuestionGradeSerializer,
    ReleaseGradeReviewSerializer,
)
from .services import GradingService


def _get_or_grade_attempt_for_view(attempt: AssignmentAttempt) -> Grade:
    grade = Grade.objects.filter(attempt=attempt).prefetch_related(
        "question_details__question__options"
    ).first()
    if grade:
        return grade
    if attempt.status == "in_progress":
        raise PermissionDenied("Assessment has not been submitted yet.")
    return GradingService.grade_attempt(attempt)


def _assert_attempt_read_permission(user, attempt: AssignmentAttempt) -> None:
    if user.role == "admin" or user.is_superuser:
        return
    if user.role == "instructor":
        if attempt.assignment.course.instructor_id == user.id:
            return
        raise PermissionDenied("Not assigned to this course.")
    if attempt.student_id != user.id:
        raise PermissionDenied("You cannot access another student's assessment records.")


class AttemptResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AttemptResultSummarySerializer

    def get(self, request, pk):
        attempt = get_object_or_404(
            AssignmentAttempt.objects.select_related("assignment__course", "student"),
            pk=pk,
        )
        _assert_attempt_read_permission(request.user, attempt)
        grade = _get_or_grade_attempt_for_view(attempt)
        return api_response(data=AttemptResultSummarySerializer(grade).data)


class AttemptReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AttemptReviewSerializer

    def get(self, request, pk):
        attempt = get_object_or_404(
            AssignmentAttempt.objects.select_related("assignment__course", "student"),
            pk=pk,
        )
        _assert_attempt_read_permission(request.user, attempt)
        grade = _get_or_grade_attempt_for_view(attempt)

        # Students cannot view answer keys/explanations until review is released
        if request.user.role == "student" and not grade.review_released:
            raise PermissionDenied(
                "Detailed answer review is held for instructor verification and has not been released yet."
            )
        return api_response(data=AttemptReviewSerializer(grade).data)


class GradeSubmissionView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = GradeSubmissionRequestSerializer

    def post(self, request, pk):
        submission = get_object_or_404(
            Submission.objects.select_related("attempt__assignment__course"),
            pk=pk,
        )
        CurriculumService.assert_course_manage_permission(
            request.user, submission.assignment.course
        )
        ser = GradeSubmissionRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        grade = GradingService.grade_attempt(
            submission.attempt,
            actor=request.user,
            release_if_objective=ser.validated_data.get("release_review", True),
            request=request,
        )
        remarks = ser.validated_data.get("remarks", "")
        if ser.validated_data.get("release_review", True) and not grade.review_released:
            grade = GradingService.release_review(
                grade, actor=request.user, remarks=remarks, request=request
            )
        elif remarks:
            grade.instructor_remarks = remarks
            grade.save(update_fields=["instructor_remarks"])

        return api_response(
            data=AttemptReviewSerializer(grade).data,
            message="Submission graded.",
        )


class OverrideQuestionGradeView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = OverrideQuestionGradeSerializer

    def post(self, request, pk):
        grade = get_object_or_404(
            Grade.objects.select_related("attempt__assignment__course", "submission"),
            pk=pk,
        )
        ser = OverrideQuestionGradeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        updated = GradingService.override_question_grade(
            grade=grade,
            question_id=d["question"],
            new_marks=d["marks"],
            reason=d["reason"],
            feedback=d.get("feedback", ""),
            actor=request.user,
            release_after=d.get("release_after", True),
            request=request,
        )
        return api_response(
            data=AttemptReviewSerializer(updated).data,
            message="Question grade overridden and logged.",
        )


class ReleaseGradeReviewView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = ReleaseGradeReviewSerializer

    def post(self, request, pk):
        grade = get_object_or_404(
            Grade.objects.select_related("attempt__assignment__course", "submission"),
            pk=pk,
        )
        ser = ReleaseGradeReviewSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        updated = GradingService.release_review(
            grade=grade,
            actor=request.user,
            remarks=ser.validated_data.get("remarks", ""),
            request=request,
        )
        return api_response(
            data=AttemptReviewSerializer(updated).data,
            message="Assessment review released to student.",
        )
