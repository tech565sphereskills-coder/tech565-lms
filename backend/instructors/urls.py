from django.urls import path
from .views import (
    AdminInstructorListView,
    InstructorListView,
    InstructorMeView,
    InstructorStudentsListView,
)

urlpatterns = [
    path("instructors/", InstructorListView.as_view(), name="instructor_list"),
    path("instructors/me/", InstructorMeView.as_view(), name="instructor_me"),
    path("instructors/students/", InstructorStudentsListView.as_view(), name="instructor_students"),
    path("admin/instructors/", AdminInstructorListView.as_view(), name="admin_instructors_list"),
]
