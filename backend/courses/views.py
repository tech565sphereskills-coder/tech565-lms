from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from core.permissions import IsAdministrator
from core.responses import api_response
from .models import Course
from .permissions import IsAdminOrAssignedInstructor
from .selectors import CourseSelector
from .serializers import CourseSerializer, CourseWriteSerializer
from .services import CourseService


class PublicCourseListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CourseSerializer
    filterset_fields = ["difficulty_level", "status", "is_featured", "category__slug"]
    search_fields = ["title", "short_description", "category__name"]
    ordering_fields = ["title", "price", "created_at", "is_featured"]

    def get_queryset(self):
        return CourseSelector.list_visible_for_user(self.request.user)


class PublicCourseDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CourseSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return CourseSelector.list_visible_for_user(self.request.user)


class AdminCourseListCreateView(generics.ListCreateAPIView):
    queryset = Course.objects.select_related("category", "instructor").all()
    filterset_fields = ["status", "difficulty_level", "category"]
    search_fields = ["title", "slug"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdministrator()]
        return [IsAdminOrAssignedInstructor()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Course.objects.none()
        return CourseSelector.list_visible_for_user(self.request.user)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CourseWriteSerializer
        return CourseSerializer

    def create(self, request, *args, **kwargs):
        serializer = CourseWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        course = CourseService.create_course(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=CourseSerializer(course).data,
            message="Course created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class AdminCourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminOrAssignedInstructor]
    queryset = Course.objects.select_related("category", "instructor").all()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return CourseWriteSerializer
        return CourseSerializer

    def update(self, request, *args, **kwargs):
        course = self.get_object()
        serializer = CourseWriteSerializer(
            course, data=request.data, partial=kwargs.get("partial", False)
        )
        serializer.is_valid(raise_exception=True)
        updated = CourseService.update_course(
            course, serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=CourseSerializer(updated).data,
            message="Course updated successfully.",
        )


class CourseCurriculumPublicView(APIView):
    """Returns structural Course -> Module -> Topic -> Lesson outline without leaking private content."""

    permission_classes = [permissions.AllowAny]
    from curriculum.serializers import ModulePublicOutlineSerializer as _OutlineSer

    serializer_class = _OutlineSer

    def get(self, request, pk):
        from curriculum.models import Module
        from curriculum.serializers import ModulePublicOutlineSerializer

        course = get_object_or_404(Course, pk=pk)
        modules = (
            Module.objects.filter(course=course, is_published=True)
            .prefetch_related("topics__lessons")
            .order_by("order")
        )
        return api_response(
            data=ModulePublicOutlineSerializer(modules, many=True).data
        )
