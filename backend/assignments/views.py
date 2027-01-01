from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from .models import Assignment
from .selectors import AssignmentSelector
from .serializers import (
    AssignmentSerializer,
    AssignmentStaffDetailSerializer,
    AssignmentStudentDetailSerializer,
    AttachQuestionsSerializer,
)
from .services import AssignmentService


class AssignmentListCreateView(generics.ListCreateAPIView):
    serializer_class = AssignmentSerializer
    filterset_fields = ["course", "module", "topic", "difficulty", "publication_status"]
    search_fields = ["title", "topic_label", "description"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructorOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Assignment.objects.none()
        return AssignmentSelector.list_visible_for_user(self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = AssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assignment = AssignmentService.create_assignment(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=AssignmentStaffDetailSerializer(assignment).data,
            message="Assignment created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class AssignmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Assignment.objects.select_related("course").prefetch_related("question_links__question")

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [permissions.IsAuthenticated()]
        return [IsInstructorOrAdmin()]

    def get_serializer_class(self):
        user = getattr(self.request, "user", None)
        if user and user.is_authenticated and (user.role in ("admin", "instructor") or user.is_superuser):
            return AssignmentStaffDetailSerializer
        return AssignmentStudentDetailSerializer

    def get_object(self):
        obj = super().get_object()
        user = self.request.user
        if user.role == "admin" or user.is_superuser:
            return obj
        if user.role == "instructor":
            if obj.course.instructor_id != user.id:
                raise PermissionDenied("Not assigned to this course.")
            return obj
        if obj.publication_status != "published":
            raise PermissionDenied("Assignment is not published.")
        enrolled = Enrollment.objects.filter(
            student=user,
            course=obj.course,
            status__in=("approved", "active", "completed"),
        ).exists()
        if not enrolled:
            raise PermissionDenied("Active enrollment required to access this assignment.")
        return obj

    def perform_update(self, serializer):
        obj = self.get_object()
        CurriculumService.assert_course_manage_permission(self.request.user, obj.course)
        if serializer.validated_data.get("publication_status") == "published":
            AssignmentService.validate_publishable(obj)
        serializer.save()

    def perform_destroy(self, instance):
        CurriculumService.assert_course_manage_permission(self.request.user, instance.course)
        instance.delete()


class AssignmentAttachQuestionsView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AttachQuestionsSerializer

    def post(self, request, pk):
        assignment = get_object_or_404(Assignment.objects.select_related("course"), pk=pk)
        ser = AttachQuestionsSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        updated = AssignmentService.attach_questions(
            assignment,
            ser.validated_data["question_ids"],
            actor=request.user,
            request=request,
        )
        return api_response(
            data=AssignmentStaffDetailSerializer(updated).data,
            message="Questions attached to assignment.",
        )


class AssignmentPublishView(APIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = AssignmentStaffDetailSerializer

    def post(self, request, pk):
        assignment = get_object_or_404(Assignment.objects.select_related("course"), pk=pk)
        updated = AssignmentService.publish_assignment(
            assignment, actor=request.user, request=request
        )
        return api_response(
            data=AssignmentStaffDetailSerializer(updated).data,
            message="Assignment published successfully.",
        )


class AdminAssignmentListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = AssignmentSerializer
    queryset = Assignment.objects.select_related("course").all()
    filterset_fields = ["course", "publication_status", "difficulty"]
