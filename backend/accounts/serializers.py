from django.contrib.auth import authenticate
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from .models import User


class UserSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    joined_at = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "role",
            "avatar_url",
            "learning_preference",
            "skill_level",
            "is_verified",
            "policy_accepted_at",
            "policy_version",
            "joined_at",
            "status",
        ]
        read_only_fields = ["id", "policy_accepted_at", "policy_version", "joined_at"]

    def get_id(self, obj: User) -> str:
        return str(obj.id)

    def get_joined_at(self, obj: User) -> str:
        return obj.joined_at.isoformat()


class StudentRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirmation = serializers.CharField(write_only=True, required=False, allow_blank=True)
    selected_course = serializers.CharField(write_only=True, required=False, allow_blank=True)
    course_id = serializers.CharField(write_only=True, required=False, allow_blank=True)
    accept_policy = serializers.BooleanField(write_only=True, required=False, default=False)
    policy_version = serializers.CharField(write_only=True, required=False, allow_blank=True, default="2026.1")

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "learning_preference",
            "skill_level",
            "password",
            "password_confirmation",
            "selected_course",
            "course_id",
            "accept_policy",
            "policy_version",
        ]

    def validate(self, attrs):
        pwd = attrs.get("password", "")
        pwd_confirm = attrs.get("password_confirmation", "")
        if pwd_confirm and pwd != pwd_confirm:
            raise serializers.ValidationError(
                {"password_confirmation": "Passwords do not match."}
            )
        if not attrs.get("selected_course") and attrs.get("course_id"):
            attrs["selected_course"] = attrs["course_id"]
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        if email == "admin":
            email = "admin@tech565.edu"
        password = attrs["password"]
        candidate = User.objects.filter(email__iexact=email).first()
        if not candidate or not candidate.check_password(password):
            raise AuthenticationFailed("Invalid email or password.")
        if candidate.status == "pending":
            raise AuthenticationFailed(
                "Your registration is pending administrator approval. You cannot log in until an admin accepts your account."
            )
        if not candidate.is_active or candidate.status == "inactive":
            raise AuthenticationFailed("This account has been deactivated or removed.")
        if candidate.role == "student" and not candidate.is_verified:
            raise AuthenticationFailed(
                "Please verify your email address before signing in. Check your inbox for your 6-digit verification code."
            )
        attrs["user"] = candidate
        return attrs


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class VerifyEmailSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(required=False, allow_blank=True)
    resend = serializers.BooleanField(required=False, default=False)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
    password = serializers.CharField(min_length=8)


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    new_password_confirmation = serializers.CharField(write_only=True, required=False)

    def validate(self, attrs):
        confirm = attrs.get("new_password_confirmation")
        if confirm is not None and attrs["new_password"] != confirm:
            raise serializers.ValidationError(
                {"new_password_confirmation": "New passwords do not match."}
            )
        return attrs


class AdminCreateUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=User.ROLE_CHOICES, default="instructor")

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "role",
            "learning_preference",
            "skill_level",
            "password",
        ]


class AdminUpdateUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "phone_number",
            "role",
            "status",
            "learning_preference",
            "skill_level",
        ]
