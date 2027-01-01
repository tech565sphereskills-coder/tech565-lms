from rest_framework import serializers
from .models import InstructorProfile


class InstructorProfileSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(source="user.first_name", required=False)
    last_name = serializers.CharField(source="user.last_name", required=False)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = InstructorProfile
        fields = [
            "id",
            "first_name",
            "last_name",
            "email",
            "title",
            "bio",
            "years_of_experience",
            "specialties",
            "created_at",
        ]
