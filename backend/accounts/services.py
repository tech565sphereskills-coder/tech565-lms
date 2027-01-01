from datetime import timedelta
import hashlib
import secrets
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework_simplejwt.tokens import RefreshToken
from audit_logs.services import AuditService
from instructors.models import InstructorProfile
from students.models import StudentProfile
from .models import EmailVerificationToken, User
from .selectors import UserSelector
from .tasks import send_transactional_email_task


def _hash_code(code: str) -> str:
    return hashlib.sha256(code.encode("utf-8")).hexdigest()


def _generate_code() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


class AuthService:
    @staticmethod
    @transaction.atomic
    def register_student(validated_data: dict, request=None) -> User:
        password = validated_data.pop("password")
        validated_data.pop("password_confirmation", None)
        selected_course = validated_data.pop("selected_course", "").strip()
        validated_data.pop("course_id", None)
        accept_policy = bool(validated_data.pop("accept_policy", False))
        policy_version = str(validated_data.pop("policy_version", "2026.1") or "2026.1").strip()

        email = validated_data["email"].strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise ValidationError({"email": "A user with this email already exists."})

        user = User.objects.create_user(
            password=password,
            role="student",
            status="pending",
            is_active=False,
            is_verified=False,
            policy_accepted_at=timezone.now() if accept_policy else None,
            policy_version=policy_version if accept_policy else "",
            **{**validated_data, "email": email},
        )
        StudentProfile.objects.create(
            user=user,
            learning_preference=user.learning_preference,
            skill_level=user.skill_level,
            selected_course_slug=selected_course,
        )

        if selected_course:
            import uuid as _uuid
            from django.db.models import Q as _Q
            from courses.models import Course
            from enrollments.services import EnrollmentService

            try:
                _uuid.UUID(str(selected_course))
                chosen_course = Course.objects.filter(pk=selected_course).first()
            except ValueError:
                chosen_course = Course.objects.filter(
                    _Q(external_id=selected_course) | _Q(slug=selected_course)
                ).first()
            if chosen_course:
                EnrollmentService.request_or_create_enrollment(
                    student=user,
                    course=chosen_course,
                    selected_level=user.skill_level,
                    request=request,
                )

        raw_code = AuthService.issue_verification_code(user)
        user._dev_verification_code = raw_code
        email_addr = user.email
        first_name = user.first_name
        transaction.on_commit(
            lambda: send_transactional_email_task.delay(
                "Verify your TECH565 SPHERE SKILLS account",
                f"Welcome {first_name}! Your 6-digit verification code is: {raw_code}",
                email_addr,
            )
        )
        AuditService.log(
            action="USER_REGISTERED",
            actor=user,
            target_type="User",
            target_id=str(user.id),
            request=request,
            metadata={"role": "student", "selected_course": selected_course},
        )
        return user

    @staticmethod
    def issue_verification_code(user: User, ttl_minutes: int = 30) -> str:
        raw_code = _generate_code()
        EmailVerificationToken.objects.create(
            user=user,
            code_hash=_hash_code(raw_code),
            expires_at=timezone.now() + timedelta(minutes=ttl_minutes),
        )
        return raw_code

    @staticmethod
    @transaction.atomic
    def verify_email(email: str, code: str, request=None) -> User:
        user = UserSelector.get_by_email(email)
        if not user:
            raise ValidationError({"email": "No account found for this email address."})

        token = (
            EmailVerificationToken.objects.filter(user=user, used_at__isnull=True)
            .order_by("-created_at")
            .first()
        )
        if not token or token.expires_at < timezone.now():
            raise ValidationError({"code": "Verification code is missing or expired."})
        if token.code_hash != _hash_code(code.strip()):
            raise ValidationError({"code": "Invalid verification code."})

        token.used_at = timezone.now()
        token.save(update_fields=["used_at"])
        user.is_verified = True
        user.save(update_fields=["is_verified"])
        AuditService.log(
            action="EMAIL_VERIFIED",
            actor=user,
            target_type="User",
            target_id=str(user.id),
            request=request,
        )
        return user

    @staticmethod
    def resend_verification_code(email: str) -> str:
        user = UserSelector.get_by_email(email)
        if not user:
            raise ValidationError({"email": "No account found for this email address."})
        raw_code = AuthService.issue_verification_code(user)
        send_transactional_email_task.delay(
            "Your new TECH565 verification code",
            f"Your new TECH565 verification code is: {raw_code}",
            user.email,
        )
        return raw_code

    @staticmethod
    def authenticate_and_issue_tokens(user: User, request=None) -> dict:
        if user.status == "pending":
            raise AuthenticationFailed(
                "Your registration is pending administrator approval. You cannot log in until an admin accepts your account."
            )
        if user.status == "inactive" or not user.is_active:
            raise AuthenticationFailed("Account is deactivated or removed. Contact an administrator.")
        refresh = RefreshToken.for_user(user)
        AuditService.log(
            action="USER_LOGIN",
            actor=user,
            target_type="User",
            target_id=str(user.id),
            request=request,
            metadata={"role": user.role},
        )
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }

    @staticmethod
    def logout_refresh_token(refresh_token: str, actor: User, request=None) -> None:
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except Exception as exc:
            raise ValidationError({"refresh": "Invalid or expired refresh token."}) from exc
        AuditService.log(
            action="USER_LOGOUT",
            actor=actor,
            target_type="User",
            target_id=str(actor.id),
            request=request,
        )

    @staticmethod
    def build_password_reset_token(user: User) -> str:
        uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        return f"{uidb64}:{token}"

    @staticmethod
    def request_password_reset(email: str) -> None:
        user = UserSelector.get_by_email(email)
        if not user:
            return
        token = AuthService.build_password_reset_token(user)
        send_transactional_email_task.delay(
            "TECH565 SPHERE SKILLS Password Reset",
            f"Use this reset token to set a new password: {token}",
            user.email,
        )

    @staticmethod
    def confirm_password_reset(token_str: str, new_password: str, request=None) -> User:
        if ":" not in token_str:
            raise ValidationError({"token": "Invalid reset token format."})
        uidb64, raw_token = token_str.split(":", 1)
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except Exception as exc:
            raise ValidationError({"token": "Invalid reset token."}) from exc

        if not default_token_generator.check_token(user, raw_token):
            raise ValidationError({"token": "Reset token is invalid or expired."})

        validate_password(new_password, user)
        user.set_password(new_password)
        user.save(update_fields=["password"])
        AuditService.log(
            action="PASSWORD_RESET",
            actor=user,
            target_type="User",
            target_id=str(user.id),
            request=request,
        )
        return user

    @staticmethod
    def change_password(
        user: User, current_password: str, new_password: str, request=None
    ) -> None:
        if not user.check_password(current_password):
            raise ValidationError({"current_password": "Current password is incorrect."})
        validate_password(new_password, user)
        user.set_password(new_password)
        user.save(update_fields=["password"])
        AuditService.log(
            action="PASSWORD_CHANGED",
            actor=user,
            target_type="User",
            target_id=str(user.id),
            request=request,
        )

    @staticmethod
    @transaction.atomic
    def admin_create_user(validated_data: dict, actor: User, request=None) -> User:
        raw_password = validated_data.pop("password", "").strip()
        if not raw_password:
            raw_password = secrets.token_urlsafe(12)
        role = validated_data.get("role", "instructor")
        email = validated_data["email"].strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise ValidationError({"email": "A user with this email already exists."})

        user = User.objects.create_user(
            password=raw_password,
            status="active",
            is_verified=True,
            is_staff=(role == "admin"),
            **{**validated_data, "email": email},
        )
        if role == "student":
            StudentProfile.objects.get_or_create(
                user=user,
                defaults={
                    "learning_preference": user.learning_preference,
                    "skill_level": user.skill_level,
                },
            )
        elif role == "instructor":
            InstructorProfile.objects.get_or_create(user=user)

        token = AuthService.build_password_reset_token(user)
        send_transactional_email_task.delay(
            f"Your TECH565 {role.title()} Account is Active",
            f"Hello {user.first_name}, an administrator created your {role} account. Onboarding token: {token}",
            user.email,
        )
        AuditService.log(
            action="ADMIN_USER_CREATED",
            actor=actor,
            target_type="User",
            target_id=str(user.id),
            request=request,
            metadata={"created_role": role},
        )
        return user

    @staticmethod
    def _blacklist_user_tokens(user: User) -> None:
        try:
            from rest_framework_simplejwt.token_blacklist.models import (
                BlacklistedToken,
                OutstandingToken,
            )
            for token in OutstandingToken.objects.filter(user=user):
                BlacklistedToken.objects.get_or_create(token=token)
        except Exception:
            pass

    @staticmethod
    def set_user_active_state(
        target: User, active: bool, actor: User, request=None
    ) -> User:
        if target.pk == actor.pk and not active:
            raise ValidationError({"detail": "Administrators cannot deactivate themselves."})
        was_pending = target.status == "pending"
        target.is_active = active
        target.status = "active" if active else "inactive"
        target.save(update_fields=["is_active", "status"])
        if not active:
            AuthService._blacklist_user_tokens(target)
        if active and was_pending and target.email:
            email_addr = target.email
            first_name = target.first_name
            transaction.on_commit(
                lambda: send_transactional_email_task.delay(
                    "Your TECH565 SPHERE SKILLS account has been approved",
                    f"Hello {first_name}, an administrator has accepted your registration. You can now sign in to your Student Dashboard.",
                    email_addr,
                )
            )
        AuditService.log(
            action="USER_APPROVED" if (active and was_pending) else ("USER_ACTIVATED" if active else "USER_DEACTIVATED"),
            actor=actor,
            target_type="User",
            target_id=str(target.id),
            request=request,
        )
        return target

    @staticmethod
    @transaction.atomic
    def delete_user(target: User, actor: User, request=None) -> None:
        if target.pk == actor.pk:
            raise ValidationError({"detail": "Administrators cannot remove themselves."})
        target_id = str(target.id)
        target_email = target.email
        target_role = target.role
        AuthService._blacklist_user_tokens(target)
        AuditService.log(
            action="USER_DELETED",
            actor=actor,
            target_type="User",
            target_id=target_id,
            request=request,
            metadata={"email": target_email, "role": target_role},
        )
        target.delete()
