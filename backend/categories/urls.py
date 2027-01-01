from django.urls import path
from .views import (
    AdminCategoryDetailView,
    AdminCategoryListCreateView,
    PublicCategoryListView,
)

urlpatterns = [
    path("courses/categories/", PublicCategoryListView.as_view(), name="course_categories"),
    path("admin/categories/", AdminCategoryListCreateView.as_view(), name="admin_categories"),
    path(
        "admin/categories/<uuid:pk>/",
        AdminCategoryDetailView.as_view(),
        name="admin_category_detail",
    ),
]
