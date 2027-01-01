import uuid
from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone
from core.models import BaseUUIDModel

PHONE_REGEX_VALIDATOR = RegexValidator(
    regex=r"^\+?[0-9\s\-()]{8,20}$",
    message="Enter a valid phone number (8 to 20 digits, optional + prefix).",
)


class UserManager(BaseUserManager):
    """Custom user manager authenticating with normalized email addresses."""

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        normalized = self.normalize_email(email).lower()
        user = self.model(email=normalized, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("role", "admin")
        extra_fields.setdefault("status", "active")
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_verified", True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ("student", "Student"),
        ("instructor", "Instructor"),
        ("admin", "Administrator"),
    ]
    STATUS_CHOICES = [
        ("active", "Active"),
        ("inactive", "Inactive"),
        ("pending", "Pending"),
    ]
    LEARNING_PREF_CHOICES = [
        ("Self-Paced", "Self-Paced"),
        ("One-on-One Mentorship", "One-on-One Mentorship"),
        ("Hybrid Cohort", "Hybrid Cohort"),
    ]
    SKILL_LEVEL_CHOICES = [
        ("Beginner", "Beginner"),
        ("Intermediate", "Intermediate"),
        ("Advanced", "Advanced"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    first_name = models.CharField(max_length=120)
    last_name = models.CharField(max_length=120)
    email = models.EmailField(unique=True, db_index=True)
    phone_number = models.CharField(
        max_length=32,
        blank=True,
        default="",
        validators=[PHONE_REGEX_VALIDATOR],
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="student", db_index=True)
    avatar_url = models.URLField(blank=True, default="")
    learning_preference = models.CharField(
        max_length=40,
        choices=LEARNING_PREF_CHOICES,
        default="One-on-One Mentorship",
    )
    skill_level = models.CharField(
        max_length=20,
        choices=SKILL_LEVEL_CHOICES,
        default="Beginner",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active", db_index=True)
    is_verified = models.BooleanField(default=False)
    policy_accepted_at = models.DateTimeField(null=True, blank=True)
    policy_version = models.CharField(max_length=32, blank=True, default="")
    joined_at = models.DateField(default=timezone.localdate)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    class Meta:
        ordering = ["-joined_at", "email"]

    def __str__(self) -> str:
        return f"{self.first_name} {self.last_name} ({self.email})"


class EmailVerificationToken(BaseUUIDModel):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="verification_tokens",
    )
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "-created_at"])]
