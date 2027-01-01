from django.contrib.auth import get_user_model
from django.db.models import Avg, Count, Q, Sum
from django.utils.dateparse import parse_date
from audit_logs.models import AuditLog
from certificates.models import Certificate
from contact.models import ContactInquiry
from courses.models import Course
from enrollments.models import Enrollment
from examinations.models import ExaminationResult
from grading.models import Grade
from payments.models import CertificatePayment
from submissions.models import AssignmentAttempt

User = get_user_model()


class AnalyticsSelector:
    @staticmethod
    def _apply_date_filters(qs, start_date: str | None, end_date: str | None, field: str = "created_at"):
        if start_date:
            d = parse_date(start_date)
            if d:
                qs = qs.filter(**{f"{field}__date__gte": d})
        if end_date:
            d = parse_date(end_date)
            if d:
                qs = qs.filter(**{f"{field}__date__lte": d})
        return qs

    @staticmethod
    def get_platform_overview(
        course_id: str | None = None,
        instructor_id: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> dict:
        courses_qs = Course.objects.all()
        enrollments_qs = Enrollment.objects.all()
        attempts_qs = AssignmentAttempt.objects.exclude(status="in_progress")
        grades_qs = Grade.objects.all()
        exams_qs = ExaminationResult.objects.all()
        certs_qs = Certificate.objects.all()
        payments_qs = CertificatePayment.objects.all()

        if instructor_id:
            courses_qs = courses_qs.filter(instructor_id=instructor_id)
            enrollments_qs = enrollments_qs.filter(course__instructor_id=instructor_id)
            attempts_qs = attempts_qs.filter(assignment__course__instructor_id=instructor_id)
            grades_qs = grades_qs.filter(attempt__assignment__course__instructor_id=instructor_id)
            exams_qs = exams_qs.filter(examination__course__instructor_id=instructor_id)
            certs_qs = certs_qs.filter(course__instructor_id=instructor_id)
            payments_qs = payments_qs.filter(certificate__course__instructor_id=instructor_id)

        if course_id:
            courses_qs = courses_qs.filter(id=course_id)
            enrollments_qs = enrollments_qs.filter(course_id=course_id)
            attempts_qs = attempts_qs.filter(assignment__course_id=course_id)
            grades_qs = grades_qs.filter(attempt__assignment__course_id=course_id)
            exams_qs = exams_qs.filter(examination__course_id=course_id)
            certs_qs = certs_qs.filter(course_id=course_id)
            payments_qs = payments_qs.filter(certificate__course_id=course_id)

        enrollments_qs = AnalyticsSelector._apply_date_filters(enrollments_qs, start_date, end_date)
        attempts_qs = AnalyticsSelector._apply_date_filters(attempts_qs, start_date, end_date)
        exams_qs = AnalyticsSelector._apply_date_filters(exams_qs, start_date, end_date)
        certs_qs = AnalyticsSelector._apply_date_filters(certs_qs, start_date, end_date)
        payments_qs = AnalyticsSelector._apply_date_filters(payments_qs, start_date, end_date)

        enr_agg = enrollments_qs.aggregate(
            total=Count("id"),
            pending=Count("id", filter=Q(status="pending")),
            active=Count("id", filter=Q(status__in=("approved", "active"))),
            completed=Count("id", filter=Q(status="completed")),
            avg_progress=Avg("progress_percentage"),
        )
        asg_agg = attempts_qs.aggregate(
            total_submissions=Count("id"),
            passed_count=Count("id", filter=Q(passed=True)),
            avg_percentage=Avg("percentage"),
        )
        exam_agg = exams_qs.aggregate(
            total_results=Count("id"),
            passed_count=Count("id", filter=Q(passed=True)),
            avg_percentage=Avg("percentage"),
        )
        cert_agg = certs_qs.aggregate(
            total=Count("id"),
            issued=Count("id", filter=Q(status="issued")),
            pending_verification=Count("id", filter=Q(status="pending_payment_verification")),
            revoked=Count("id", filter=Q(status="revoked")),
        )
        pay_agg = payments_qs.aggregate(
            total=Count("id"),
            under_review=Count("id", filter=Q(status="under_review")),
            approved=Count("id", filter=Q(status="approved")),
            rejected=Count("id", filter=Q(status="rejected")),
            approved_revenue=Sum("amount", filter=Q(status="approved")),
        )

        total_sub = asg_agg["total_submissions"] or 0
        total_ex = exam_agg["total_results"] or 0

        return {
            "users": {
                "total_students": User.objects.filter(role="student", is_active=True).count(),
                "total_instructors": User.objects.filter(role="instructor", is_active=True).count(),
            },
            "courses": {
                "total": courses_qs.count(),
                "published": courses_qs.filter(status="published").count(),
            },
            "enrollments": {
                "total": enr_agg["total"] or 0,
                "pending": enr_agg["pending"] or 0,
                "active": enr_agg["active"] or 0,
                "completed": enr_agg["completed"] or 0,
                "average_progress_percentage": round(float(enr_agg["avg_progress"] or 0), 2),
            },
            "assignments": {
                "total_submissions": total_sub,
                "passed_submissions": asg_agg["passed_count"] or 0,
                "pass_rate_percentage": round((asg_agg["passed_count"] or 0) * 100.0 / total_sub, 2)
                if total_sub
                else 0.0,
                "average_score_percentage": round(float(asg_agg["avg_percentage"] or 0), 2),
                "pending_manual_grading": grades_qs.filter(requires_manual_review=True).count(),
            },
            "examinations": {
                "total_results": total_ex,
                "passed_results": exam_agg["passed_count"] or 0,
                "pass_rate_percentage": round((exam_agg["passed_count"] or 0) * 100.0 / total_ex, 2)
                if total_ex
                else 0.0,
                "average_score_percentage": round(float(exam_agg["avg_percentage"] or 0), 2),
            },
            "certificates": {
                "total": cert_agg["total"] or 0,
                "issued": cert_agg["issued"] or 0,
                "pending_payment_verification": cert_agg["pending_verification"] or 0,
                "revoked": cert_agg["revoked"] or 0,
            },
            "payments": {
                "total": pay_agg["total"] or 0,
                "under_review": pay_agg["under_review"] or 0,
                "approved": pay_agg["approved"] or 0,
                "rejected": pay_agg["rejected"] or 0,
                "approved_revenue": str(pay_agg["approved_revenue"] or 0),
            },
        }

    @staticmethod
    def get_admin_dashboard() -> dict:
        overview = AnalyticsSelector.get_platform_overview()
        recent_logs = list(
            AuditLog.objects.select_related("actor")
            .values("id", "action", "actor__email", "target_type", "target_id", "created_at")[:15]
        )
        return {
            "overview": overview,
            "pending_queues": {
                "enrollments_pending_approval": overview["enrollments"]["pending"],
                "payments_under_review": overview["payments"]["under_review"],
                "submissions_requiring_manual_review": overview["assignments"]["pending_manual_grading"],
                "new_contact_inquiries": ContactInquiry.objects.filter(status="new").count(),
            },
            "recent_audit_logs": [
                {
                    "id": str(log["id"]),
                    "action": log["action"],
                    "actor_email": log["actor__email"] or "system",
                    "target_type": log["target_type"],
                    "target_id": log["target_id"],
                    "created_at": log["created_at"].isoformat(),
                }
                for log in recent_logs
            ],
        }
