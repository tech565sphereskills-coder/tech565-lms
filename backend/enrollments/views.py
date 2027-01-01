import uuid
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.views import APIView
from core.permissions import IsAdministrator, IsInstructorOrAdmin, IsOwnerOrAdmin, IsStudent
from core.responses import api_response
from courses.models import Course
from .models import AttendanceRecord, Enrollment
from .serializers import (
    AttendanceCreateSerializer,
    AttendanceExcuseReviewSerializer,
    AttendanceExcuseSerializer,
    AttendanceRecordSerializer,
    AttendanceUpdateSerializer,
    EnrollmentCreateSerializer,
    EnrollmentSerializer,
    EnrollmentTimetableSerializer,
)
from .services import EnrollmentService


class EnrollmentDecisionSerializer(serializers.Serializer):
    remarks = serializers.CharField(required=False, allow_blank=True, default="")


class EnrollmentListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EnrollmentSerializer
    filterset_fields = ["status", "course"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Enrollment.objects.none()
        user = self.request.user
        qs = Enrollment.objects.select_related("course", "student").prefetch_related(
            "lesson_progress_records"
        )
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(course__instructor=user)
        return qs.filter(student=user)

    def create(self, request, *args, **kwargs):
        from django.contrib.auth import get_user_model

        serializer = EnrollmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        course_id = serializer.validated_data.get("course")
        if not course_id:
            return api_response(
                success=False,
                message="Course UUID is required.",
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        course = get_object_or_404(Course, pk=course_id)
        target_student = request.user
        student_id = serializer.validated_data.get("student")
        if student_id and (request.user.role == "admin" or request.user.is_superuser):
            target_student = get_object_or_404(get_user_model(), pk=student_id)
        enrollment, created = EnrollmentService.request_or_create_enrollment(
            student=target_student,
            course=course,
            selected_level=serializer.validated_data.get("selected_level"),
            payment_gateway=serializer.validated_data.get("payment_gateway", "manual"),
            payment_reference=serializer.validated_data.get("payment_reference", ""),
            request=request,
        )
        return api_response(
            data=EnrollmentSerializer(enrollment).data,
            message="Enrolled in course." if created else "Already enrolled in course.",
            status_code=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class CourseEnrollEndpointView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EnrollmentCreateSerializer

    def post(self, request, pk):
        try:
            uuid.UUID(str(pk))
            course = get_object_or_404(Course, pk=pk)
        except ValueError:
            course = get_object_or_404(
                Course, Q(external_id=str(pk)) | Q(slug=str(pk))
            )
        ser = EnrollmentCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        enrollment, created = EnrollmentService.request_or_create_enrollment(
            student=request.user,
            course=course,
            selected_level=ser.validated_data.get("selected_level"),
            request=request,
        )
        return api_response(
            data={"enrolled": True, "enrollment": EnrollmentSerializer(enrollment).data},
            message="Enrolled in course." if created else "Enrollment updated.",
            status_code=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class EnrollmentDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = EnrollmentSerializer
    queryset = Enrollment.objects.select_related("course", "student").all()


class EnrollmentProgressView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = EnrollmentSerializer

    def get(self, request, pk):
        enrollment = get_object_or_404(
            Enrollment.objects.select_related("course", "student"), pk=pk
        )
        self.check_object_permissions(request, enrollment)
        return api_response(data=EnrollmentSerializer(enrollment).data)


class EnrollmentDecisionView(APIView):
    permission_classes = [IsAdministrator]
    serializer_class = EnrollmentDecisionSerializer
    decision = "approve"

    def post(self, request, pk):
        enrollment = get_object_or_404(Enrollment, pk=pk)
        ser = EnrollmentDecisionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        remarks = ser.validated_data.get("remarks", "")
        if self.decision == "approve":
            updated = EnrollmentService.approve_enrollment(
                enrollment, actor=request.user, remarks=remarks, request=request
            )
            msg = "Enrollment approved."
        else:
            updated = EnrollmentService.reject_enrollment(
                enrollment, actor=request.user, remarks=remarks, request=request
            )
            msg = "Enrollment rejected."
        return api_response(data=EnrollmentSerializer(updated).data, message=msg)


class EnrollmentTimetableView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        enrollment = get_object_or_404(
            Enrollment.objects.select_related("course", "student"), pk=pk
        )
        if (
            request.user.role not in ("admin", "instructor")
            and not request.user.is_superuser
            and enrollment.student_id != request.user.id
        ):
            return api_response(
                success=False,
                message="You do not have permission to view this timetable.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        return api_response(data=EnrollmentSerializer(enrollment).data)

    def patch(self, request, pk):
        if request.user.role not in ("admin", "instructor") and not request.user.is_superuser:
            return api_response(
                success=False,
                message="Only staff can update course timetables.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        enrollment = get_object_or_404(Enrollment, pk=pk)
        ser = EnrollmentTimetableSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        for field in ("timetable_start_date", "timetable_end_date", "timetable_notes"):
            if field in ser.validated_data:
                setattr(enrollment, field, ser.validated_data[field])
        enrollment.save(
            update_fields=[
                "timetable_start_date",
                "timetable_end_date",
                "timetable_notes",
                "updated_at",
            ]
        )
        return api_response(
            data=EnrollmentSerializer(enrollment).data,
            message="Course timetable updated.",
        )


class AttendanceListCreateView(generics.ListCreateAPIView):
    serializer_class = AttendanceRecordSerializer
    filterset_fields = ["enrollment", "status", "excuse_status"]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsInstructorOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AttendanceRecord.objects.none()
        user = self.request.user
        qs = AttendanceRecord.objects.select_related(
            "enrollment",
            "enrollment__student",
            "enrollment__course",
            "makeup_fee_payment",
        )
        if user.role == "admin" or user.is_superuser:
            return qs
        if user.role == "instructor":
            return qs.filter(enrollment__course__instructor=user)
        return qs.filter(enrollment__student=user)

    def create(self, request, *args, **kwargs):
        from payments.services import PaymentService

        ser = AttendanceCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        record = ser.save(
            marked_by=request.user,
            marked_at=timezone.now(),
        )
        if record.status == "absent":
            payment = PaymentService.ensure_missed_class_fee_payment(
                record.enrollment, actor=request.user, request=request
            )
            record.fee_required = True
            record.makeup_fee_payment = payment
            record.save(update_fields=["fee_required", "makeup_fee_payment", "updated_at"])
        return api_response(
            data=AttendanceRecordSerializer(record).data,
            message="Attendance session created.",
            status_code=status.HTTP_201_CREATED,
        )


class AttendanceDetailUpdateView(APIView):
    permission_classes = [IsInstructorOrAdmin]

    def patch(self, request, pk):
        from payments.services import PaymentService

        record = get_object_or_404(
            AttendanceRecord.objects.select_related("enrollment", "enrollment__course", "enrollment__student"),
            pk=pk,
        )
        ser = AttendanceUpdateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        if "notes" in data:
            record.notes = data["notes"]
        if "session_date" in data:
            record.session_date = data["session_date"]
        if "session_title" in data:
            record.session_title = data["session_title"]
        if "status" in data:
            new_status = data["status"]
            record.status = new_status
            record.marked_by = request.user
            record.marked_at = timezone.now()
            if new_status == "absent":
                payment = PaymentService.ensure_missed_class_fee_payment(
                    record.enrollment, actor=request.user, request=request
                )
                record.fee_required = True
                record.makeup_fee_payment = payment
            elif new_status in ("present", "excused", "makeup_unlocked"):
                record.fee_required = False
        record.save()
        return api_response(
            data=AttendanceRecordSerializer(record).data,
            message="Attendance record updated.",
        )


class AttendanceExcuseSubmitView(APIView):
    permission_classes = [IsStudent]

    def post(self, request, pk):
        record = get_object_or_404(
            AttendanceRecord.objects.select_related("enrollment"), pk=pk
        )
        if record.enrollment.student_id != request.user.id:
            return api_response(
                success=False,
                message="You can only submit excuses for your own attendance records.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        ser = AttendanceExcuseSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        record.excuse_reason = ser.validated_data["reason"]
        record.excuse_status = "pending"
        record.save(update_fields=["excuse_reason", "excuse_status", "updated_at"])
        return api_response(
            data=AttendanceRecordSerializer(record).data,
            message="Excuse request submitted for review.",
        )


class AttendanceExcuseReviewView(APIView):
    permission_classes = [IsInstructorOrAdmin]

    def post(self, request, pk):
        from payments.services import PaymentService

        record = get_object_or_404(
            AttendanceRecord.objects.select_related("enrollment", "enrollment__course", "enrollment__student"),
            pk=pk,
        )
        ser = AttendanceExcuseReviewSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        decision = ser.validated_data["decision"]
        notes = ser.validated_data.get("notes", "")
        if decision == "approve":
            record.excuse_status = "approved"
            record.status = "excused"
            record.fee_required = False
        else:
            record.excuse_status = "rejected"
            record.status = "absent"
            payment = PaymentService.ensure_missed_class_fee_payment(
                record.enrollment, actor=request.user, request=request
            )
            record.fee_required = True
            record.makeup_fee_payment = payment
        if notes:
            record.notes = notes
        record.marked_by = request.user
        record.marked_at = timezone.now()
        record.save()
        return api_response(
            data=AttendanceRecordSerializer(record).data,
            message=f"Excuse request {decision}d.",
        )
