from rest_framework import generics, serializers
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsOwnerOrAdmin, IsStudent
from core.responses import api_response
from .models import StudentProfile
from .serializers import StudentProfileSerializer
from .services import StudentProfileService


class StudentProgressSummarySerializer(serializers.Serializer):
    student_id = serializers.CharField()
    skill_level = serializers.CharField()
    learning_preference = serializers.CharField()
    enrolled_courses_count = serializers.IntegerField()
    completed_lessons_count = serializers.IntegerField()
    average_progress_percentage = serializers.IntegerField()


class StudentProfileMeView(APIView):
    permission_classes = [IsStudent, IsOwnerOrAdmin]
    serializer_class = StudentProfileSerializer

    def get(self, request):
        profile = StudentProfileService.get_or_create_profile(request.user)
        self.check_object_permissions(request, profile)
        return api_response(data=StudentProfileSerializer(profile).data)

    def patch(self, request):
        profile = StudentProfileService.get_or_create_profile(request.user)
        self.check_object_permissions(request, profile)
        serializer = StudentProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = StudentProfileService.update_profile(
            request.user,
            serializer.validated_data,
            request=request,
        )
        return api_response(
            data=StudentProfileSerializer(updated).data,
            message="Student profile updated.",
        )


class StudentProgressSummaryView(APIView):
    permission_classes = [IsStudent]
    serializer_class = StudentProgressSummarySerializer

    def get(self, request):
        from django.db.models import Avg
        from enrollments.models import Enrollment
        from lessons.models import LessonProgress

        profile = StudentProfileService.get_or_create_profile(request.user)
        enrollments = Enrollment.objects.filter(
            student=request.user,
            status__in=("approved", "active", "completed"),
        )
        enrolled_count = enrollments.count()
        completed_lessons = LessonProgress.objects.filter(
            student=request.user,
            is_completed=True,
        ).count()
        avg_progress = int(
            round(enrollments.aggregate(avg=Avg("progress_percentage"))["avg"] or 0)
        )
        return api_response(
            data={
                "student_id": str(request.user.id),
                "skill_level": profile.skill_level,
                "learning_preference": profile.learning_preference,
                "enrolled_courses_count": enrolled_count,
                "completed_lessons_count": completed_lessons,
                "average_progress_percentage": avg_progress,
            }
        )


class AdminStudentListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = StudentProfileSerializer
    queryset = StudentProfile.objects.select_related("user").all()
    search_fields = ["user__first_name", "user__last_name", "user__email"]
