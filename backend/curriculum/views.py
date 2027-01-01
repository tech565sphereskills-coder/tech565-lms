from rest_framework import generics, status
from core.permissions import IsInstructorOrAdmin
from core.responses import api_response
from .models import Module, Topic
from .serializers import ModuleSerializer, TopicSerializer
from .services import CurriculumService


class ModuleListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = ModuleSerializer
    queryset = Module.objects.select_related("course").prefetch_related("topics").all()
    filterset_fields = ["course", "is_published"]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        module = CurriculumService.create_module(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=ModuleSerializer(module).data,
            message="Module created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class ModuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = ModuleSerializer
    queryset = Module.objects.select_related("course").all()

    def perform_update(self, serializer):
        CurriculumService.assert_course_manage_permission(
            self.request.user, self.get_object().course
        )
        serializer.save()

    def perform_destroy(self, instance):
        CurriculumService.assert_course_manage_permission(self.request.user, instance.course)
        instance.delete()


class TopicListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = TopicSerializer
    queryset = Topic.objects.select_related("module__course").all()
    filterset_fields = ["module"]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        topic = CurriculumService.create_topic(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=TopicSerializer(topic).data,
            message="Topic created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class TopicDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsInstructorOrAdmin]
    serializer_class = TopicSerializer
    queryset = Topic.objects.select_related("module__course").all()

    def perform_update(self, serializer):
        CurriculumService.assert_course_manage_permission(
            self.request.user, self.get_object().module.course
        )
        serializer.save()

    def perform_destroy(self, instance):
        CurriculumService.assert_course_manage_permission(
            self.request.user, instance.module.course
        )
        instance.delete()
