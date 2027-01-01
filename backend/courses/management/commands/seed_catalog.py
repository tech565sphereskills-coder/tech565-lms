import json
from decimal import Decimal
from pathlib import Path
import re
from django.core.management.base import BaseCommand
from django.utils.text import slugify
from accounts.models import User
from categories.models import CourseCategory
from courses.models import Course
from curriculum.models import Module, Topic
from lessons.models import Lesson


def _parse_naira(price_str: str) -> Decimal:
    digits = re.sub(r"[^0-9]", "", price_str or "")
    return Decimal(digits) if digits else Decimal("0")


class Command(BaseCommand):
    help = "Seed categories, 55 courses, modules, topics, and starter lessons into the database."

    def handle(self, *args, **options):
        seed_path = Path(__file__).resolve().parents[2] / "seed_courses.json"
        if not seed_path.exists():
            self.stderr.write(self.style.ERROR(f"Missing {seed_path}"))
            return

        data = json.loads(seed_path.read_text(encoding="utf-8"))
        default_instructor = User.objects.filter(role="instructor").first()

        cat_order = {}
        courses_created = 0
        modules_created = 0
        lessons_created = 0

        for idx, item in enumerate(data):
            cat_name = item["category"]
            if cat_name not in cat_order:
                cat_order[cat_name] = len(cat_order) + 1
            cat_obj, _ = CourseCategory.objects.get_or_create(
                name=cat_name,
                defaults={
                    "slug": slugify(cat_name),
                    "display_order": cat_order[cat_name],
                    "description": f"TECH565 training track for {cat_name}.",
                },
            )

            course_obj, c_new = Course.objects.update_or_create(
                slug=item["slug"],
                defaults={
                    "external_id": item["id"],
                    "title": item["title"],
                    "short_description": item["short_description"],
                    "description": item["overview"],
                    "category": cat_obj,
                    "image_url": item["image_url"],
                    "difficulty_level": item["level"],
                    "duration": item["duration"],
                    "topics_summary": item.get("topics", []),
                    "learning_objectives": item.get("topics", [])[:4],
                    "instructor": default_instructor,
                    "status": "published",
                    "price": _parse_naira(item.get("price", "")),
                    "price_display": item.get("price", "₦50,000"),
                    "is_featured": idx < 6,
                    "is_programming": item.get("is_programming", True),
                    "default_language": item.get("default_language", "python"),
                },
            )
            if c_new:
                courses_created += 1

            # Create Module -> Topic -> Lesson hierarchy if course has none yet
            if not course_obj.modules.exists():
                for m_idx, mod_data in enumerate(item.get("curriculum", []), start=1):
                    mod_obj = Module.objects.create(
                        course=course_obj,
                        title=mod_data.get("module", f"Module {m_idx}"),
                        description=f"{course_obj.title} — {mod_data.get('duration', '2 Weeks')}",
                        order=m_idx,
                        is_published=True,
                    )
                    modules_created += 1
                    for t_idx, topic_title in enumerate(
                        mod_data.get("topics", ["Core Concepts"]), start=1
                    ):
                        topic_obj = Topic.objects.create(
                            module=mod_obj,
                            title=topic_title,
                            order=t_idx,
                        )
                        Lesson.objects.create(
                            topic=topic_obj,
                            title=f"{topic_title} Walkthrough",
                            description=f"Structured guided lesson covering {topic_title} in {course_obj.title}.",
                            text_content=f"Master {topic_title} with hands-on exercises and best practices.",
                            estimated_duration_minutes=30,
                            display_order=1,
                            publication_status="published",
                        )
                        lessons_created += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Catalog seeded: {CourseCategory.objects.count()} categories, "
                f"{Course.objects.count()} courses ({courses_created} created), "
                f"{modules_created} modules, {lessons_created} lessons."
            )
        )
