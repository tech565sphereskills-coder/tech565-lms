from rest_framework import serializers
from .models import AttendanceRecord, Enrollment


class AttendanceRecordSerializer(serializers.ModelSerializer):
    student_id = serializers.UUIDField(source="enrollment.student_id", read_only=True)
    student_name = serializers.SerializerMethodField()
    student_email = serializers.EmailField(source="enrollment.student.email", read_only=True)
    course_id = serializers.UUIDField(source="enrollment.course_id", read_only=True)
    course_title = serializers.CharField(source="enrollment.course.title", read_only=True)
    payment_status = serializers.CharField(
        source="makeup_fee_payment.status", read_only=True, default=""
    )
    payment_amount = serializers.DecimalField(
        source="makeup_fee_payment.amount",
        max_digits=12,
        decimal_places=2,
        read_only=True,
        default=None,
    )

    class Meta:
        model = AttendanceRecord
        fields = [
            "id",
            "enrollment",
            "student_id",
            "student_name",
            "student_email",
            "course_id",
            "course_title",
            "session_date",
            "session_title",
            "status",
            "notes",
            "excuse_reason",
            "excuse_status",
            "fee_required",
            "makeup_fee_payment",
            "payment_status",
            "payment_amount",
            "marked_by",
            "marked_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "student_id",
            "student_name",
            "student_email",
            "course_id",
            "course_title",
            "excuse_reason",
            "excuse_status",
            "fee_required",
            "makeup_fee_payment",
            "payment_status",
            "payment_amount",
            "marked_by",
            "marked_at",
            "created_at",
            "updated_at",
        ]

    def get_student_name(self, obj: AttendanceRecord) -> str:
        student = obj.enrollment.student
        return f"{student.first_name} {student.last_name}".strip() or student.email


class AttendanceCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AttendanceRecord
        fields = ["enrollment", "session_date", "session_title", "status", "notes"]


class AttendanceUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=["scheduled", "present", "absent", "excused", "makeup_unlocked"],
        required=False,
    )
    notes = serializers.CharField(required=False, allow_blank=True)
    session_date = serializers.DateField(required=False)
    session_title = serializers.CharField(max_length=160, required=False)


class AttendanceExcuseSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=5, max_length=1000)


class AttendanceExcuseReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["approve", "reject"])
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class EnrollmentTimetableSerializer(serializers.Serializer):
    timetable_start_date = serializers.DateField(required=False, allow_null=True)
    timetable_end_date = serializers.DateField(required=False, allow_null=True)
    timetable_notes = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class EnrollmentSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source="course.title", read_only=True)
    course_slug = serializers.CharField(source="course.slug", read_only=True)
    student_email = serializers.EmailField(source="student.email", read_only=True)
    completed_lesson_ids = serializers.SerializerMethodField()
    attendance_summary = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = [
            "id",
            "student",
            "student_email",
            "course",
            "course_title",
            "course_slug",
            "selected_level",
            "status",
            "progress_percentage",
            "completed_lessons_count",
            "total_lessons_count",
            "completed_lesson_ids",
            "last_accessed_lesson",
            "payment_gateway",
            "payment_reference",
            "timetable_start_date",
            "timetable_end_date",
            "timetable_notes",
            "attendance_summary",
            "remarks",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "student",
            "status",
            "progress_percentage",
            "completed_lessons_count",
            "total_lessons_count",
            "completed_lesson_ids",
            "last_accessed_lesson",
            "attendance_summary",
            "created_at",
            "updated_at",
        ]

    def get_completed_lesson_ids(self, obj: Enrollment) -> list[str]:
        return [
            str(lid)
            for lid in obj.lesson_progress_records.filter(is_completed=True).values_list(
                "lesson_id", flat=True
            )
        ]

    def get_attendance_summary(self, obj: Enrollment) -> dict:
        records = list(obj.attendance_records.all())
        return {
            "total": len(records),
            "present": sum(1 for r in records if r.status == "present"),
            "absent": sum(1 for r in records if r.status == "absent"),
            "excused": sum(1 for r in records if r.status == "excused"),
            "makeup_unlocked": sum(1 for r in records if r.status == "makeup_unlocked"),
            "fee_required_count": sum(1 for r in records if r.fee_required),
        }


class EnrollmentCreateSerializer(serializers.Serializer):
    student = serializers.UUIDField(required=False)
    course = serializers.UUIDField(required=False)
    selected_level = serializers.ChoiceField(
        choices=["Beginner", "Intermediate", "Advanced"],
        required=False,
    )
    payment_gateway = serializers.ChoiceField(
        choices=["free", "manual", "paystack", "flutterwave"],
        required=False,
        default="manual",
    )
    payment_reference = serializers.CharField(required=False, allow_blank=True, default="")
