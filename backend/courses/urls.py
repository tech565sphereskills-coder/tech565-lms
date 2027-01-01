from django.urls import path
from .views import (
    AdminCourseDetailView,
    AdminCourseListCreateView,
    CourseCurriculumPublicView,
    PublicCourseDetailView,
    PublicCourseListView,
)

urlpatterns = [
    path("courses/", PublicCourseListView.as_view(), name="course_list"),
    path(
        "courses/<uuid:pk>/curriculum/",
        CourseCurriculumPublicView.as_view(),
        name="course_curriculum",
    ),
    path("courses/<slug:slug>/", PublicCourseDetailView.as_view(), name="course_detail"),
    path("admin/courses/", AdminCourseListCreateView.as_view(), name="admin_courses"),
    path(
        "admin/courses/<uuid:pk>/",
        AdminCourseDetailView.as_view(),
        name="admin_course_detail",
    ),
]
