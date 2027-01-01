from rest_framework import generics, permissions
from rest_framework.views import APIView
from accounts.models import User
from accounts.serializers import UserSerializer
from core.permissions import IsAdministrator, IsInstructor, IsOwnerOrAdmin
from core.responses import api_response
from .models import InstructorProfile
from .serializers import InstructorProfileSerializer


class InstructorListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = InstructorProfileSerializer
    queryset = InstructorProfile.objects.select_related("user").filter(user__is_active=True)


class InstructorMeView(APIView):
    permission_classes = [IsInstructor, IsOwnerOrAdmin]
    serializer_class = InstructorProfileSerializer

    def get(self, request):
        profile, _ = InstructorProfile.objects.get_or_create(user=request.user)
        return api_response(data=InstructorProfileSerializer(profile).data)

    def patch(self, request):
        profile, _ = InstructorProfile.objects.get_or_create(user=request.user)
        serializer = InstructorProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        for field in ("title", "bio", "years_of_experience", "specialties"):
            if field in serializer.validated_data:
                setattr(profile, field, serializer.validated_data[field])
        profile.save()
        return api_response(
            data=InstructorProfileSerializer(profile).data,
            message="Instructor profile updated.",
        )


class InstructorStudentsListView(generics.ListAPIView):
    permission_classes = [IsInstructor]
    serializer_class = UserSerializer

    def get_queryset(self):
        return User.objects.filter(role="student", status="active")


class AdminInstructorListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = InstructorProfileSerializer
    queryset = InstructorProfile.objects.select_related("user").all()
