import os
from .base import *  # noqa: F401, F403

DEBUG = True

if not SECRET_KEY:
    # Ephemeral development key only; never used when config.settings.prod is active.
    SECRET_KEY = os.environ.get(
        "DEV_FALLBACK_KEY",
        "tech565-local-dev-ephemeral-key-do-not-use-in-prod",
    )

_HAS_SMTP_CREDS = bool(os.environ.get("EMAIL_HOST_USER") and os.environ.get("EMAIL_HOST_PASSWORD"))
EMAIL_BACKEND = os.environ.get(
    "EMAIL_BACKEND",
    "django.core.mail.backends.smtp.EmailBackend"
    if _HAS_SMTP_CREDS
    else "django.core.mail.backends.console.EmailBackend",
)

CELERY_TASK_ALWAYS_EAGER = os.environ.get("CELERY_TASK_ALWAYS_EAGER", "True").lower() in (
    "1",
    "true",
    "yes",
)
