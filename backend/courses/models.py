from django.conf import settings
from django.db import models
from django.utils.text import slugify
from categories.models import CourseCategory
from core.models import BaseUUIDModel


class Course(BaseUUIDModel):
    DIFFICULTY_CHOICES = [
        ("Beginner", "Beginner"),
        ("Intermediate", "Intermediate"),
        ("Advanced", "Advanced"),
    ]
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("published", "Published"),
        ("archived", "Archived"),
    ]

    external_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    short_description = models.TextField()
    description = models.TextField()
    category = models.ForeignKey(
        CourseCategory,
        on_delete=models.PROTECT,
        related_name="courses",
    )
    image = models.ImageField(upload_to="courses/covers/", null=True, blank=True)
    image_url = models.CharField(max_length=255, blank=True, default="")
    difficulty_level = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default="Beginner",
        db_index=True,
    )
    duration = models.CharField(max_length=64, default="8 Weeks")
    learning_objectives = models.JSONField(default=list)
    requirements = models.JSONField(default=list)
    topics_summary = models.JSONField(default=list)
    instructor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_courses",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="published",
        db_index=True,
    )
    price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    price_display = models.CharField(max_length=64, blank=True, default="₦50,000")
    is_featured = models.BooleanField(default=False, db_index=True)
    is_programming = models.BooleanField(default=True)
    default_language = models.CharField(max_length=40, blank=True, default="python")
    requires_manual_approval = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_featured", "title"]
        indexes = [
            models.Index(fields=["status", "difficulty_level"]),
            models.Index(fields=["category", "status"]),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.title
