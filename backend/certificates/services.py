from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from assignments.models import Assignment
from audit_logs.services import AuditService
from courses.models import Course
from enrollments.models import Enrollment
from examinations.models import Examination, ExaminationResult
from submissions.models import AssignmentAttempt
from .models import Certificate, CertificateEligibilityRule


class CertificateService:
    @staticmethod
    def get_rules_for_course(course: Course) -> tuple[int, bool, bool]:
        rule = CertificateEligibilityRule.objects.filter(course=course).first()
        if not rule:
            rule = CertificateEligibilityRule.objects.filter(course__isnull=True).first()
        if not rule:
            return 100, True, True
        return (
            rule.min_lesson_completion_percentage,
            rule.require_assignments_passed,
            rule.require_final_exam_passed,
        )

    @staticmethod
    def evaluate_student_eligibility(
        student, course: Course
    ) -> tuple[bool, list[str], Enrollment | None]:
        reasons: list[str] = []
        enrollment = Enrollment.objects.filter(
            student=student,
            course=course,
            status__in=("approved", "active", "completed"),
        ).first()
        if not enrollment:
            return False, ["Active course enrollment is required."], None

        min_pct, req_asg, req_exam = CertificateService.get_rules_for_course(course)
        if enrollment.progress_percentage < min_pct:
            reasons.append(
                f"Complete all required lessons ({enrollment.progress_percentage}% / {min_pct}%)."
            )

        if req_asg:
            pub_assignments = Assignment.objects.filter(
                course=course, publication_status="published"
            )
            for asg in pub_assignments:
                if not AssignmentAttempt.objects.filter(
                    student=student, assignment=asg, passed=True
                ).exists():
                    reasons.append(f"Pass required assignment: {asg.title}.")

        if req_exam:
            exams_exist = Examination.objects.filter(
                course=course, publication_status="published"
            ).exists()
            passed_exam = ExaminationResult.objects.filter(
                student=student, examination__course=course, passed=True
            ).exists()
            if exams_exist and not passed_exam:
                reasons.append("Meet final examination pass mark.")

        return len(reasons) == 0, reasons, enrollment

    @staticmethod
    @transaction.atomic
    def ensure_eligible_certificate(student, course: Course) -> Certificate:
        eligible, reasons, enrollment = CertificateService.evaluate_student_eligibility(
            student, course
        )
        if not eligible or not enrollment:
            raise PermissionDenied(" ".join(reasons))

        cert, created = Certificate.objects.get_or_create(
            student=student,
            course=course,
            defaults={
                "enrollment": enrollment,
                "student_name": f"{student.first_name} {student.last_name}".strip(),
                "course_title": course.title,
                "training_topics": list(course.topics_summary or course.learning_objectives or [])[:4],
                "completion_date": timezone.localdate(),
                "issuer_signatory": (
                    f"{course.instructor.first_name} {course.instructor.last_name}".strip()
                    if course.instructor
                    else "Oludare Micheal"
                ),
                "status": "eligible_unpaid",
            },
        )
        if created:
            AuditService.log(
                action="CERTIFICATE_ELIGIBILITY_CONFIRMED",
                actor=student,
                target_type="Certificate",
                target_id=str(cert.id),
                metadata={"certificate_id": cert.certificate_id},
            )
        return cert

    @staticmethod
    def revoke_certificate(certificate: Certificate, reason: str, actor, request=None) -> Certificate:
        if not reason.strip():
            raise ValidationError({"reason": "Revocation reason is required."})
        certificate.status = "revoked"
        certificate.revoked_reason = reason.strip()
        certificate.save(update_fields=["status", "revoked_reason", "updated_at"])
        AuditService.log(
            action="CERTIFICATE_REVOKED",
            actor=actor,
            target_type="Certificate",
            target_id=str(certificate.id),
            request=request,
            metadata={"reason": certificate.revoked_reason},
        )
        return certificate
