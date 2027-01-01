from django.urls import path
from .views import (
    AttendanceDetailUpdateView,
    AttendanceExcuseReviewView,
    AttendanceExcuseSubmitView,
    AttendanceListCreateView,
    CourseEnrollEndpointView,
    EnrollmentDecisionView,
    EnrollmentDetailView,
    EnrollmentListCreateView,
    EnrollmentProgressView,
    EnrollmentTimetableView,
)

urlpatterns = [
    path("enrollments/", EnrollmentListCreateView.as_view(), name="enrollment_list"),
    path("enrollments/<uuid:pk>/", EnrollmentDetailView.as_view(), name="enrollment_detail"),
    path(
        "enrollments/<uuid:pk>/progress/",
        EnrollmentProgressView.as_view(),
        name="enrollment_progress",
    ),
    path(
        "enrollments/<uuid:pk>/approve/",
        EnrollmentDecisionView.as_view(decision="approve"),
        name="enrollment_approve",
    ),
    path(
        "enrollments/<uuid:pk>/reject/",
        EnrollmentDecisionView.as_view(decision="reject"),
        name="enrollment_reject",
    ),
    path(
        "enrollments/<uuid:pk>/timetable/",
        EnrollmentTimetableView.as_view(),
        name="enrollment_timetable",
    ),
    path("attendance/", AttendanceListCreateView.as_view(), name="attendance_list_create"),
    path(
        "attendance/<uuid:pk>/",
        AttendanceDetailUpdateView.as_view(),
        name="attendance_detail_update",
    ),
    path(
        "attendance/<uuid:pk>/excuse/",
        AttendanceExcuseSubmitView.as_view(),
        name="attendance_excuse_submit",
    ),
    path(
        "attendance/<uuid:pk>/review-excuse/",
        AttendanceExcuseReviewView.as_view(),
        name="attendance_excuse_review",
    ),
    path("courses/<str:pk>/enroll/", CourseEnrollEndpointView.as_view(), name="course_enroll"),
]
