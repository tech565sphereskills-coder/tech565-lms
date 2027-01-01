from rest_framework import generics, permissions, status
from core.permissions import IsAdministrator
from core.responses import api_response
from .models import CourseCategory
from .serializers import CourseCategorySerializer
from .services import CategoryService


class PublicCategoryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CourseCategorySerializer
    queryset = CourseCategory.objects.filter(is_active=True)


class AdminCategoryListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = CourseCategorySerializer
    queryset = CourseCategory.objects.all()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        category = CategoryService.create_category(
            serializer.validated_data, actor=request.user, request=request
        )
        return api_response(
            data=CourseCategorySerializer(category).data,
            message="Category created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class AdminCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = CourseCategorySerializer
    queryset = CourseCategory.objects.all()

    def perform_update(self, serializer):
        CategoryService.update_category(
            self.get_object(), serializer.validated_data, actor=self.request.user, request=self.request
        )
