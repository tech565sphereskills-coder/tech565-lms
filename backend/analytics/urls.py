from django.urls import path
from .views import (
    AdminAnalyticsView,
    AdminDashboardView,
    InstructorAnalyticsView,
)

urlpatterns = [
    path("admin/analytics/", AdminAnalyticsView.as_view(), name="admin-analytics"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("instructor/analytics/", InstructorAnalyticsView.as_view(), name="instructor-analytics"),
]
