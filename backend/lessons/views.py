from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from enrollments.serializers import EnrollmentSerializer
from .models import Lesson, LessonProgress
from .permissions import CanAccessCourseLessons
from .serializers import (
    LessonCompleteRequestSerializer,
    LessonProgressSerializer,
    LessonSerializer,
)
from .services import LessonService


class LessonListCreateView(generics.ListCreateAPIView):
    serializer_class = LessonSerializer
    filterset_fields = ["topic", "topic__module", "topic__module__course", "publication_status"]
    search_fields = ["title", "description"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructorOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Lesson.objects.none()
        user = self.request.user
        qs = Lesson.objects.select_related("topic__module__course").prefetch_related("materials")
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(topic__module__course__instructor=user)
        enrolled_course_ids = Enrollment.objects.filter(
            student=user,
            status__in=("approved", "active", "completed"),
        ).values_list("course_id", flat=True)
        return qs.filter(
            topic__module__course_id__in=enrolled_course_ids,
            publication_status="published",
        )

    def create(self, request, *args, **kwargs):
        serializer = LessonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = LessonService.create_lesson(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=LessonSerializer(lesson).data,
            message="Lesson created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class LessonDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LessonSerializer
    queryset = Lesson.objects.select_related("topic__module__course").prefetch_related("materials")

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [CanAccessCourseLessons()]
        return [IsInstructorOrAdmin()]

    def perform_update(self, serializer):
        CurriculumService.assert_course_manage_permission(
            self.request.user, self.get_object().topic.module.course
        )
        serializer.save()

    def perform_destroy(self, instance):
        CurriculumService.assert_course_manage_permission(
            self.request.user, instance.topic.module.course
        )
        instance.delete()


class LessonCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated, CanAccessCourseLessons]
    serializer_class = LessonCompleteRequestSerializer

    def post(self, request, pk):
        lesson = generics.get_object_or_404(
            Lesson.objects.select_related("topic__module__course"), pk=pk
        )
        self.check_object_permissions(request, lesson)
        req_ser = LessonCompleteRequestSerializer(data=request.data)
        req_ser.is_valid(raise_exception=True)

        progress_row, enrollment = LessonService.mark_lesson_progress(
            request.user,
            lesson,
            completed=True,
            time_spent_seconds=req_ser.validated_data.get("time_spent_seconds", 0),
        )
        return api_response(
            data={
                "lesson_progress": LessonProgressSerializer(progress_row).data,
                "enrollment": EnrollmentSerializer(enrollment).data,
            },
            message="Lesson marked as completed.",
        )


class LessonToggleCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated, CanAccessCourseLessons]
    serializer_class = LessonCompleteRequestSerializer

    def post(self, request, pk):
        lesson = generics.get_object_or_404(
            Lesson.objects.select_related("topic__module__course"), pk=pk
        )
        self.check_object_permissions(request, lesson)
        existing = LessonProgress.objects.filter(
            student=request.user, lesson=lesson, is_completed=True
        ).exists()
        progress_row, enrollment = LessonService.mark_lesson_progress(
            request.user,
            lesson,
            completed=not existing,
        )
        return api_response(
            data={
                "lesson_progress": LessonProgressSerializer(progress_row).data,
                "enrollment": EnrollmentSerializer(enrollment).data,
            },
            message="Lesson progress toggled.",
        )
