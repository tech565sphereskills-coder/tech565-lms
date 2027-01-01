import os
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from accounts.models import User
from instructors.models import InstructorProfile
from students.models import StudentProfile


class Command(BaseCommand):
    help = "Seed initial Student, Instructor, and Administrator accounts for development/bootstrap."

    def handle(self, *args, **options):
        password = os.environ.get("TECH565_SEED_PASSWORD", "").strip()
        if not password:
            if not settings.DEBUG:
                raise CommandError(
                    "Set TECH565_SEED_PASSWORD before running seed_accounts in production."
                )
            password = "Tech565Dev!2026"

        accounts = [
            {
                "email": "admin@tech565.edu",
                "first_name": "Micheal",
                "last_name": "Eze",
                "role": "admin",
                "phone_number": "+2349143483411",
                "is_staff": True,
                "is_superuser": True,
            },
            {
                "email": "oludare.micheal@tech565.edu",
                "first_name": "Oludare",
                "last_name": "Micheal",
                "role": "instructor",
                "phone_number": "+2348103273004",
                "is_staff": False,
                "is_superuser": False,
            },
            {
                "email": "chiamaka.okafor@tech565.edu",
                "first_name": "Chiamaka",
                "last_name": "Okafor",
                "role": "student",
                "phone_number": "+2348012345678",
                "is_staff": False,
                "is_superuser": False,
            },
        ]

        created_count = 0
        for item in accounts:
            defaults = {
                "first_name": item["first_name"],
                "last_name": item["last_name"],
                "role": item["role"],
                "phone_number": item["phone_number"],
                "status": "active",
                "is_verified": True,
                "is_active": True,
                "is_staff": item["is_staff"],
                "is_superuser": item["is_superuser"],
            }
            user, created = User.objects.get_or_create(
                email=item["email"],
                defaults=defaults,
            )
            if not created:
                for key, value in defaults.items():
                    setattr(user, key, value)
            user.set_password(password)
            user.save()
            if created:
                created_count += 1

            if user.role == "student":
                StudentProfile.objects.get_or_create(
                    user=user,
                    defaults={
                        "learning_preference": user.learning_preference,
                        "skill_level": user.skill_level,
                    },
                )
            elif user.role == "instructor":
                InstructorProfile.objects.get_or_create(
                    user=user,
                    defaults={
                        "title": "Lead Full-Stack Developer",
                        "years_of_experience": 15,
                        "specialties": ["Python", "Django", "React", "TypeScript"],
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Bootstrapped {len(accounts)} accounts ({created_count} newly created)."
            )
        )
