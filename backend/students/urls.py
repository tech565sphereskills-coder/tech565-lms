from django.urls import path
from .views import AdminStudentListView, StudentProfileMeView, StudentProgressSummaryView

urlpatterns = [
    path("students/me/", StudentProfileMeView.as_view(), name="student_me"),
    path("students/profile/", StudentProfileMeView.as_view(), name="student_profile"),
    path("students/progress/", StudentProgressSummaryView.as_view(), name="student_progress"),
    path("admin/students/", AdminStudentListView.as_view(), name="admin_students_list"),
]
