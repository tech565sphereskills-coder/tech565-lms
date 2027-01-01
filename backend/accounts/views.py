from django.conf import settings
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsInstructorOrAdmin
from core.responses import api_response
from core.throttling import AuthRateThrottle
from .models import User
from .selectors import UserSelector
from .serializers import (
    AdminCreateUserSerializer,
    AdminUpdateUserSerializer,
    LoginSerializer,
    LogoutSerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    StudentRegistrationSerializer,
    UserSerializer,
    VerifyEmailSerializer,
)
from .services import AuthService


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]
    serializer_class = StudentRegistrationSerializer

    def post(self, request):
        serializer = StudentRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = AuthService.register_student(serializer.validated_data, request=request)
        tokens = (
            {}
            if user.status == "pending"
            else AuthService.authenticate_and_issue_tokens(user, request=request)
        )
        is_console = (
            settings.DEBUG
            and getattr(settings, "EMAIL_BACKEND", "")
            == "django.core.mail.backends.console.EmailBackend"
        )
        payload = {
            **tokens,
            "user": UserSerializer(user).data,
            "email_delivery_mode": "console" if is_console else "smtp",
            "requires_admin_approval": user.status == "pending",
        }
        if is_console and getattr(user, "_dev_verification_code", None):
            payload["dev_verification_code"] = user._dev_verification_code
        return api_response(
            data=payload,
            message=(
                "Registration submitted! An administrator must accept your account before you can log in. Verification code logged to local console."
                if is_console
                else "Registration submitted! An administrator must accept your account before you can log in."
            ),
            status_code=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        tokens = AuthService.authenticate_and_issue_tokens(user, request=request)
        return api_response(
            data={
                **tokens,
                "user": UserSerializer(user).data,
            },
            message="Signed in successfully.",
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LogoutSerializer

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        AuthService.logout_refresh_token(
            serializer.validated_data["refresh"],
            actor=request.user,
            request=request,
        )
        return api_response(message="Logged out and refresh token blacklisted.")


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]
    serializer_class = VerifyEmailSerializer

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        if serializer.validated_data.get("resend"):
            raw_code = AuthService.resend_verification_code(email)
            is_console = (
                settings.DEBUG
                and getattr(settings, "EMAIL_BACKEND", "")
                == "django.core.mail.backends.console.EmailBackend"
            )
            resend_payload: dict = {
                "sent": True,
                "email_delivery_mode": "console" if is_console else "smtp",
            }
            if is_console:
                resend_payload["dev_verification_code"] = raw_code
            return api_response(data=resend_payload, message="Verification code resent.")

        code = serializer.validated_data.get("code", "")
        user = AuthService.verify_email(email, code, request=request)
        return api_response(
            data={"verified": True, "user": UserSerializer(user).data},
            message="Email verified successfully.",
        )


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]
    serializer_class = PasswordResetRequestSerializer

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        AuthService.request_password_reset(serializer.validated_data["email"])
        return api_response(
            data={"sent": True},
            message="If the email exists, password reset instructions have been sent.",
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthRateThrottle]
    serializer_class = PasswordResetConfirmSerializer

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        AuthService.confirm_password_reset(
            serializer.validated_data["token"],
            serializer.validated_data["password"],
            request=request,
        )
        return api_response(data={"reset": True}, message="Password reset successful.")


class PasswordChangeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PasswordChangeSerializer

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        AuthService.change_password(
            request.user,
            serializer.validated_data["current_password"],
            serializer.validated_data["new_password"],
            request=request,
        )
        return api_response(message="Password changed successfully.")


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get(self, request):
        return api_response(data=UserSerializer(request.user).data)

    def patch(self, request):
        user: User = request.user
        for field in ("first_name", "last_name", "phone_number", "avatar_url"):
            if field in request.data:
                setattr(user, field, request.data[field])
        user.full_clean()
        user.save()
        return api_response(
            data=UserSerializer(user).data,
            message="Account updated.",
        )


class AdminUserListCreateView(generics.ListCreateAPIView):
    serializer_class = UserSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsInstructorOrAdmin()]
        return [IsAdministrator()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminCreateUserSerializer
        return UserSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return User.objects.none()
        return UserSelector.list_for_actor(
            self.request.user,
            self.request.query_params.get("role"),
        )

    def create(self, request, *args, **kwargs):
        serializer = AdminCreateUserSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = AuthService.admin_create_user(
            serializer.validated_data,
            actor=request.user,
            request=request,
        )
        return api_response(
            data=UserSerializer(user).data,
            message=f"{user.role.title()} account created successfully.",
            status_code=status.HTTP_201_CREATED,
        )


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdministrator]
    queryset = User.objects.all()

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return AdminUpdateUserSerializer
        return UserSerializer

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        AuthService.delete_user(target, actor=request.user, request=request)
        return api_response(
            message="User account removed successfully.",
            status_code=status.HTTP_200_OK,
        )


class AdminUserActivationView(APIView):
    permission_classes = [IsAdministrator]
    serializer_class = UserSerializer
    activate_state = True

    def post(self, request, pk):
        target = get_object_or_404(User, pk=pk)
        updated = AuthService.set_user_active_state(
            target,
            active=self.activate_state,
            actor=request.user,
            request=request,
        )
        return api_response(
            data=UserSerializer(updated).data,
            message=f"Account {'activated' if self.activate_state else 'deactivated'}.",
        )


@extend_schema(exclude=True)
class LoginAliasView(LoginView):
    pass


@extend_schema(exclude=True)
class PasswordResetAliasView(PasswordResetRequestView):
    pass


@extend_schema(exclude=True)
class PasswordResetConfirmAliasView(PasswordResetConfirmView):
    pass
