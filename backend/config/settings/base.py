from datetime import timedelta
import os
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Load backend/.env automatically when running manage.py outside Docker
_ENV_FILE = BASE_DIR / ".env"
if _ENV_FILE.exists():
    for _line in _ENV_FILE.read_text(encoding="utf-8").splitlines():
        _stripped = _line.strip()
        if not _stripped or _stripped.startswith("#") or "=" not in _stripped:
            continue
        _key, _val = _stripped.split("=", 1)
        os.environ.setdefault(_key.strip(), _val.strip().strip('"').strip("'"))

SECRET_KEY = os.environ.get("SECRET_KEY", os.environ.get("DJANGO_SECRET_KEY", ""))
DEBUG = os.environ.get("DEBUG", "True").lower() in ("1", "true", "yes")

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if h.strip()
]

DJANGO_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

THIRD_PARTY_APPS = [
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "django_filters",
    "drf_spectacular",
]

LOCAL_APPS = [
    "core",
    "audit_logs",
    "accounts",
    "students",
    "instructors",
    "categories",
    "courses",
    "curriculum",
    "lessons",
    "enrollments",
    "learning_materials",
    "assignments",
    "question_bank",
    "ai_engine",
    "submissions",
    "grading",
    "examinations",
    "certificates",
    "payments",
    "notifications",
    "messaging",
    "analytics",
    "contact",
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


def build_databases_config() -> dict:
    """
    Configure PostgreSQL from DATABASE_URL or POSTGRES_* environment variables.
    Falls back to SQLite only when no PostgreSQL configuration is supplied (e.g. dev/CI).
    """
    database_url = os.environ.get("DATABASE_URL", "").strip()
    if database_url:
        parsed = urlparse(database_url)
        if parsed.scheme in ("postgres", "postgresql"):
            qs = parse_qs(parsed.query)
            options = {}
            if qs.get("sslmode"):
                options["sslmode"] = qs["sslmode"][0]
            return {
                "default": {
                    "ENGINE": "django.db.backends.postgresql",
                    "NAME": parsed.path.lstrip("/"),
                    "USER": unquote(parsed.username or ""),
                    "PASSWORD": unquote(parsed.password or ""),
                    "HOST": parsed.hostname or "localhost",
                    "PORT": str(parsed.port or 5432),
                    "CONN_MAX_AGE": 60,
                    **({"OPTIONS": options} if options else {}),
                }
            }

    pg_db = os.environ.get("POSTGRES_DB", "").strip()
    if pg_db:
        sslmode = os.environ.get("POSTGRES_SSLMODE", "").strip()
        options = {"sslmode": sslmode} if sslmode else {}
        return {
            "default": {
                "ENGINE": "django.db.backends.postgresql",
                "NAME": pg_db,
                "USER": os.environ.get("POSTGRES_USER", "postgres"),
                "PASSWORD": os.environ.get("POSTGRES_PASSWORD", ""),
                "HOST": os.environ.get("POSTGRES_HOST", "localhost"),
                "PORT": os.environ.get("POSTGRES_PORT", "5432"),
                "CONN_MAX_AGE": 60,
                **({"OPTIONS": options} if options else {}),
            }
        }

    return {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }


DATABASES = build_databases_config()

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Africa/Lagos"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

# Email configuration (overridden in dev/prod)
EMAIL_HOST = os.environ.get("EMAIL_HOST", "")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "True").lower() in ("1", "true", "yes")
DEFAULT_FROM_EMAIL = os.environ.get(
    "DEFAULT_FROM_EMAIL",
    "TECH565 SPHERE SKILLS <tech565sphereskills@gmail.com>",
)

# Redis & Celery
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", REDIS_URL)
CELERY_RESULT_BACKEND = os.environ.get("CELERY_RESULT_BACKEND", REDIS_URL)
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = TIME_ZONE

# External AI & Sandbox Configuration (loaded via environment variables only)
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
OPENAI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
CODE_SANDBOX_URL = os.environ.get("CODE_SANDBOX_URL", "")
CODE_SANDBOX_API_KEY = os.environ.get("CODE_SANDBOX_API_KEY", "")
PAYSTACK_SECRET_KEY = os.environ.get("PAYSTACK_SECRET_KEY", "")
FLUTTERWAVE_SECRET_KEY = os.environ.get("FLUTTERWAVE_SECRET_KEY", "")
FLUTTERWAVE_WEBHOOK_HASH = os.environ.get("FLUTTERWAVE_WEBHOOK_HASH", "")
SANDBOX_SUPPORTED_LANGUAGES = [
    lang.strip().lower()
    for lang in os.environ.get(
        "SANDBOX_SUPPORTED_LANGUAGES",
        "python,javascript,typescript,java,c,cpp,csharp,go,kotlin,swift,r",
    ).split(",")
    if lang.strip()
]

# REST Framework & Security
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
    "DEFAULT_PAGINATION_CLASS": "core.pagination.StandardResultsSetPagination",
    "PAGE_SIZE": 25,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "core.exceptions.custom_exception_handler",
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": os.environ.get("THROTTLE_ANON_RATE", "120/hour"),
        "user": os.environ.get("THROTTLE_USER_RATE", "1200/hour"),
        "auth": os.environ.get("THROTTLE_AUTH_RATE", "30/hour"),
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=int(os.environ.get("JWT_ACCESS_MINUTES", "60"))
    ),
    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=int(os.environ.get("JWT_REFRESH_DAYS", "7"))
    ),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

SPECTACULAR_SETTINGS = {
    "TITLE": "TECH565 SPHERE SKILLS API",
    "DESCRIPTION": (
        "Production REST API for TECH565 SPHERE SKILLS LMS: authentication, RBAC, "
        "courses, curriculum, AI assessments, timed exams, grading, certificates, and payments."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "UserStatusEnum": "accounts.models.User.STATUS_CHOICES",
        "CourseStatusEnum": "courses.models.Course.STATUS_CHOICES",
        "EnrollmentStatusEnum": "enrollments.models.Enrollment.STATUS_CHOICES",
        "DifficultyLevelEnum": "courses.models.Course.DIFFICULTY_CHOICES",
        "QuestionApprovalStatusEnum": "question_bank.models.Question.APPROVAL_STATUS_CHOICES",
        "AIJobStatusEnum": "ai_engine.models.AIGenerationJob.JOB_STATUS_CHOICES",
        "AttemptStatusEnum": "submissions.models.AssignmentAttempt.STATUS_CHOICES",
        "SubmissionStatusEnum": "submissions.models.Submission.STATUS_CHOICES",
        "GradingMethodEnum": "grading.models.QuestionGradeDetail.GRADING_METHOD_CHOICES",
        "CertificateStatusEnum": "certificates.models.Certificate.STATUS_CHOICES",
        "CertificateEmailStatusEnum": "certificates.models.Certificate.EMAIL_STATUS_CHOICES",
        "CertificatePaymentStatusEnum": "payments.models.CertificatePayment.STATUS_CHOICES",
        "PaymentGatewayEnum": "payments.models.CertificatePayment.GATEWAY_CHOICES",
        "PaymentPurposeEnum": "payments.models.CertificatePayment.PURPOSE_CHOICES",
        "NotificationTypeEnum": "notifications.models.Notification.NOTIFICATION_TYPE_CHOICES",
        "ContactInquiryStatusEnum": "contact.models.ContactInquiry.STATUS_CHOICES",
    },
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
        },
    },
    "loggers": {
        "django.request": {
            "handlers": ["console"],
            "level": "WARNING",
            "propagate": False,
        },
    },
}
