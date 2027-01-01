from django.core.management.base import BaseCommand
from django.db import transaction
from accounts.models import User
from assignments.models import Assignment, AssignmentQuestionLink
from certificates.models import CertificateEligibilityRule
from core.models import SiteSettings
from courses.models import Course
from curriculum.models import Module, Topic
from enrollments.models import Enrollment
from examinations.models import Examination
from payments.models import PaymentSettings
from question_bank.models import Question, QuestionOption, QuestionTestCase


class Command(BaseCommand):
    help = "Seed starter LMS questions, assignments, examinations, enrollments, eligibility rules, and settings."

    @transaction.atomic
    def handle(self, *args, **options):
        SiteSettings.get_settings()
        PaymentSettings.get_settings()
        CertificateEligibilityRule.objects.get_or_create(
            course=None,
            defaults={
                "min_lesson_completion_percentage": 100,
                "require_assignments_passed": True,
                "require_final_exam_passed": True,
            },
        )

        instructor = User.objects.filter(role="instructor").first()
        student = User.objects.filter(role="student").first()

        starter_courses = list(
            Course.objects.filter(status="published").order_by("created_at")[:5]
        )
        questions_created = 0
        assignments_created = 0
        exams_created = 0

        for course in starter_courses:
            mod = Module.objects.filter(course=course).order_by("order").first()
            topic = Topic.objects.filter(module=mod).order_by("order").first() if mod else None

            if student:
                Enrollment.objects.get_or_create(
                    student=student,
                    course=course,
                    defaults={"selected_level": course.difficulty_level, "status": "active"},
                )

            if not Question.objects.filter(course=course).exists():
                q1 = Question.objects.create(
                    course=course,
                    module=mod,
                    topic=topic,
                    question_text=f"In {course.title}, which practice best ensures maintainable modular code?",
                    question_type="multiple_choice",
                    difficulty=course.difficulty_level,
                    topic_label="Core Foundations",
                    expected_answer="Small single-responsibility modules with input validation",
                    explanation="Separating responsibilities makes modules predictable, testable, and reusable.",
                    marks=25,
                    approval_status="approved",
                    created_by=instructor,
                )
                QuestionOption.objects.create(
                    question=q1,
                    label="Small single-responsibility modules with input validation",
                    is_correct=True,
                    order=1,
                )
                QuestionOption.objects.create(
                    question=q1,
                    label="Mutating shared global state across files",
                    is_correct=False,
                    order=2,
                )
                QuestionOption.objects.create(
                    question=q1,
                    label="Hardcoding API credentials inside controllers",
                    is_correct=False,
                    order=3,
                )

                q2 = Question.objects.create(
                    course=course,
                    module=mod,
                    topic=topic,
                    question_text=f"True or False: Boundary input validation in {course.title} remains necessary even when automated tests exist.",
                    question_type="true_false",
                    difficulty=course.difficulty_level,
                    topic_label="Reliability & Security",
                    expected_answer="True",
                    explanation="Runtime inputs from clients must always be validated explicitly.",
                    marks=25,
                    approval_status="approved",
                    created_by=instructor,
                )
                QuestionOption.objects.create(question=q2, label="True", is_correct=True, order=1)
                QuestionOption.objects.create(question=q2, label="False", is_correct=False, order=2)

                q3 = Question.objects.create(
                    course=course,
                    module=mod,
                    topic=topic,
                    question_text=f"Write a {course.default_language or 'python'} snippet reading integers a, b from stdin and printing their sum.",
                    question_type="practical_programming",
                    difficulty=course.difficulty_level,
                    language=course.default_language or "python",
                    topic_label="Practical Problem Solving",
                    expected_answer="Reads stdin values and outputs sum cleanly.",
                    explanation="Parse input lines explicitly and print the computed output.",
                    marks=50,
                    approval_status="approved",
                    created_by=instructor,
                )
                QuestionTestCase.objects.create(
                    question=q3,
                    name="Standard positive sum",
                    input_data="4 6\n",
                    expected_output="10",
                    marks_weight=1,
                )
                questions_created += 3

            if not Assignment.objects.filter(course=course).exists():
                qs = list(
                    Question.objects.filter(course=course, approval_status="approved")[:3]
                )
                asg = Assignment.objects.create(
                    course=course,
                    module=mod,
                    topic=topic,
                    title=f"{course.title} — Module 1 Practical Assessment",
                    description=f"Complete foundational and practical exercises for {course.title}.",
                    instructions=[
                        "Answer all questions before the server timer expires.",
                        "Draft responses are autosaved automatically.",
                    ],
                    topic_label="Core Foundations",
                    difficulty=course.difficulty_level,
                    total_marks=sum(q.marks for q in qs) or 100,
                    number_of_questions=len(qs),
                    duration_minutes=30,
                    maximum_attempts=3,
                    pass_mark=60,
                    publication_status="published",
                    created_by=instructor,
                )
                for idx, q in enumerate(qs, start=1):
                    AssignmentQuestionLink.objects.create(
                        assignment=asg, question=q, order=idx
                    )
                assignments_created += 1

            if not Examination.objects.filter(course=course).exists():
                Examination.objects.create(
                    course=course,
                    title=f"{course.title} Final Certification Examination",
                    description=f"Comprehensive curriculum examination required for TECH565 certification in {course.title}.",
                    instructions=[
                        "Complete all lessons and required course assignments prior to starting.",
                        "Passing score is 70%.",
                    ],
                    total_questions=min(30, Question.objects.filter(course=course, approval_status="approved").count() or 3),
                    duration_minutes=60,
                    pass_mark_percentage=70,
                    marks_per_question=10,
                    attempt_limit=2,
                    publication_status="published",
                    created_by=instructor,
                )
                exams_created += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"LMS seeded: {questions_created} questions, {assignments_created} assignments, {exams_created} exams."
            )
        )
