from django.db import models
from core.models import BaseUUIDModel


class ContactInquiry(BaseUUIDModel):
    STATUS_CHOICES = [
        ("new", "New"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
    ]

    full_name = models.CharField(max_length=160)
    email = models.EmailField()
    phone_number = models.CharField(max_length=30, blank=True, default="")
    subject = models.CharField(max_length=220)
    message = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="new",
        db_index=True,
    )
    admin_notes = models.TextField(blank=True, default="")

    class Meta:
        verbose_name_plural = "Contact Inquiries"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Inquiry({self.email}: {self.subject})"
