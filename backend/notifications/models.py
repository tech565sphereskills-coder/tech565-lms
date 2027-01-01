from django.conf import settings
from django.db import models
from core.models import BaseUUIDModel


class Notification(BaseUUIDModel):
    NOTIFICATION_TYPE_CHOICES = [
        ("enrollment", "Enrollment"),
        ("assignment", "Assignment"),
        ("grade", "Grade"),
        ("examination", "Examination"),
        ("certificate", "Certificate"),
        ("payment", "Payment"),
        ("message", "Message"),
        ("system", "System"),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=32,
        choices=NOTIFICATION_TYPE_CHOICES,
        default="system",
        db_index=True,
    )
    is_read = models.BooleanField(default=False, db_index=True)
    read_at = models.DateTimeField(null=True, blank=True)
    action_url = models.CharField(max_length=255, blank=True, default="")
    metadata = models.JSONField(default=dict)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["recipient", "is_read", "-created_at"])]

    def __str__(self) -> str:
        return f"Notification({self.recipient.email}: {self.title})"
