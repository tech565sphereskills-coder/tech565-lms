from rest_framework import generics, permissions, status
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from curriculum.services import CurriculumService
from enrollments.models import Enrollment
from .models import LearningMaterial
from .serializers import LearningMaterialSerializer


class LearningMaterialListCreateView(generics.ListCreateAPIView):
    serializer_class = LearningMaterialSerializer
    filterset_fields = ["lesson", "file_type"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructorOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return LearningMaterial.objects.none()
        user = self.request.user
        qs = LearningMaterial.objects.select_related("lesson__topic__module__course")
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(lesson__topic__module__course__instructor=user)
        enrolled_course_ids = Enrollment.objects.filter(
            student=user,
            status__in=("approved", "active", "completed"),
        ).values_list("course_id", flat=True)
        return qs.filter(lesson__topic__module__course_id__in=enrolled_course_ids)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = serializer.validated_data["lesson"]
        CurriculumService.assert_course_manage_permission(
            request.user, lesson.topic.module.course
        )
        material = serializer.save(uploaded_by=request.user)
        return api_response(
            data=LearningMaterialSerializer(material).data,
            message="Learning material uploaded.",
            status_code=status.HTTP_201_CREATED,
        )
