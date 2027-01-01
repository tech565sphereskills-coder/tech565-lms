from decimal import Decimal
import uuid
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from accounts.tasks import send_transactional_email_task
from audit_logs.services import AuditService
from certificates.models import Certificate
from certificates.services import CertificateService
from certificates.tasks import generate_and_email_certificate_task
from courses.models import Course
from enrollments.models import Enrollment
from .gateways import FlutterwaveGatewayClient, PaystackGatewayClient
from .models import CertificatePayment, PaymentReceipt, PaymentSettings

User = get_user_model()


class PaymentService:
    @staticmethod
    def create_certificate_payment(
        student, course_id, transaction_reference="", request=None
    ) -> CertificatePayment:
        course = Course.objects.filter(id=course_id).first()
        if not course:
            raise ValidationError({"course_id": "Course not found."})

        settings_obj = PaymentSettings.get_settings()
        if settings_obj.certificate_fee <= 0:
            raise ValidationError(
                "Certificate fee has not been configured by the administrator yet."
            )

        certificate = CertificateService.ensure_eligible_certificate(student, course)

        with transaction.atomic():
            locked_cert = Certificate.objects.select_for_update().get(pk=certificate.pk)
            if (
                locked_cert.status == "issued"
                or CertificatePayment.objects.filter(
                    certificate=locked_cert, status="approved"
                ).exists()
            ):
                raise ValidationError("Certificate payment has already been approved.")
            if locked_cert.status == "revoked":
                raise PermissionDenied("Revoked certificates cannot accept payments.")

            under_review = CertificatePayment.objects.filter(
                certificate=locked_cert, status="under_review"
            ).first()
            if under_review:
                raise ValidationError(
                    "A receipt is already under administrator review for this certificate."
                )

            existing_pending = CertificatePayment.objects.filter(
                certificate=locked_cert, status="pending"
            ).first()
            if existing_pending:
                if transaction_reference:
                    existing_pending.transaction_reference = transaction_reference
                existing_pending.amount = settings_obj.certificate_fee
                existing_pending.save(update_fields=["transaction_reference", "amount", "updated_at"])
                return existing_pending

            payment = CertificatePayment.objects.create(
                student=student,
                certificate=locked_cert,
                amount=settings_obj.certificate_fee,
                bank_name=settings_obj.bank_name,
                account_number=settings_obj.account_number,
                account_name=settings_obj.account_name,
                transaction_reference=transaction_reference,
                status="pending",
            )
            AuditService.log(
                action="CERTIFICATE_PAYMENT_CREATED",
                actor=student,
                target_type="CertificatePayment",
                target_id=str(payment.id),
                request=request,
                metadata={
                    "certificate_id": locked_cert.certificate_id,
                    "amount": str(payment.amount),
                    "account_number": payment.account_number,
                },
            )
            return payment

    @staticmethod
    def _parse_course_tuition(course: Course) -> Decimal:
        if getattr(course, "price", None):
            try:
                val = Decimal(str(course.price))
                if val > 0:
                    return val
            except Exception:
                pass
        price_display = str(getattr(course, "price_display", "") or "")
        digits = "".join(ch for ch in price_display if ch.isdigit())
        if digits:
            return Decimal(digits)
        return Decimal("0")

    @staticmethod
    def create_course_tuition_payment(
        student, course_id, transaction_reference="", request=None
    ) -> CertificatePayment:
        course = Course.objects.filter(id=course_id).first()
        if not course:
            raise ValidationError({"course_id": "Course not found."})

        amount = PaymentService._parse_course_tuition(course)
        if amount <= 0:
            raise ValidationError("This course does not require a tuition payment.")

        settings_obj = PaymentSettings.get_settings()
        with transaction.atomic():
            existing_open = (
                CertificatePayment.objects.filter(
                    student=student,
                    course=course,
                    purpose="course",
                    status__in=["pending", "under_review"],
                )
                .order_by("-created_at")
                .first()
            )
            if existing_open:
                if transaction_reference:
                    existing_open.transaction_reference = transaction_reference
                    existing_open.save(update_fields=["transaction_reference", "updated_at"])
                return existing_open

            payment = CertificatePayment.objects.create(
                student=student,
                course=course,
                purpose="course",
                amount=amount,
                bank_name=settings_obj.bank_name,
                account_number=settings_obj.account_number,
                account_name=settings_obj.account_name,
                transaction_reference=transaction_reference,
                status="pending",
            )
            AuditService.log(
                action="COURSE_TUITION_PAYMENT_CREATED",
                actor=student,
                target_type="CertificatePayment",
                target_id=str(payment.id),
                request=request,
                metadata={"course_id": str(course.id), "amount": str(payment.amount)},
            )
            return payment

    @staticmethod
    def ensure_missed_class_fee_payment(
        enrollment: Enrollment, actor=None, request=None
    ) -> CertificatePayment:
        tuition = PaymentService._parse_course_tuition(enrollment.course)
        fee_amount = (tuition * Decimal("0.25")).quantize(Decimal("0.01"))
        settings_obj = PaymentSettings.get_settings()
        with transaction.atomic():
            existing = (
                CertificatePayment.objects.filter(
                    student=enrollment.student,
                    course=enrollment.course,
                    enrollment=enrollment,
                    purpose="missed_class_fee",
                    status__in=["pending", "under_review"],
                )
                .order_by("-created_at")
                .first()
            )
            if existing:
                return existing

            payment = CertificatePayment.objects.create(
                student=enrollment.student,
                course=enrollment.course,
                enrollment=enrollment,
                purpose="missed_class_fee",
                amount=fee_amount,
                bank_name=settings_obj.bank_name,
                account_number=settings_obj.account_number,
                account_name=settings_obj.account_name,
                status="pending",
                admin_remarks="25% missed-class / timetable extension fee per TECH565 Attendance Policy.",
            )
            AuditService.log(
                action="MISSED_CLASS_FEE_GENERATED",
                actor=actor or enrollment.student,
                target_type="CertificatePayment",
                target_id=str(payment.id),
                request=request,
                metadata={
                    "enrollment_id": str(enrollment.id),
                    "course_id": str(enrollment.course_id),
                    "amount": str(fee_amount),
                },
            )
            return payment

    @staticmethod
    def upload_receipt(
        payment: CertificatePayment,
        student,
        receipt_file,
        transaction_reference="",
        request=None,
    ) -> CertificatePayment:
        with transaction.atomic():
            locked = CertificatePayment.objects.select_for_update().select_related(
                "certificate", "course"
            ).get(pk=payment.pk)
            if locked.student_id != student.id:
                raise PermissionDenied("You may only upload receipts for your own payments.")
            if locked.status == "approved":
                raise ValidationError("Approved payments cannot be modified.")

            PaymentReceipt.objects.create(
                payment=locked,
                receipt_file=receipt_file,
                original_filename=receipt_file.name,
            )
            if transaction_reference:
                locked.transaction_reference = transaction_reference
            locked.status = "under_review"
            locked.save(update_fields=["status", "transaction_reference", "updated_at"])

            target_label = locked.course.title if locked.course_id else str(locked.id)
            if locked.purpose == "certificate" and locked.certificate_id:
                cert = Certificate.objects.select_for_update().get(pk=locked.certificate_id)
                cert.status = "pending_payment_verification"
                cert.save(update_fields=["status", "updated_at"])
                target_label = cert.certificate_id

            AuditService.log(
                action="PAYMENT_RECEIPT_UPLOADED",
                actor=student,
                target_type="CertificatePayment",
                target_id=str(locked.id),
                request=request,
                metadata={
                    "purpose": locked.purpose,
                    "target": target_label,
                    "filename": receipt_file.name,
                },
            )

            admin_emails = list(
                User.objects.filter(role="admin", is_active=True).values_list(
                    "email", flat=True
                )
            )
            if admin_emails:
                subject = f"[TECH565] {locked.get_purpose_display()} Receipt Pending Review ({target_label})"
                body = (
                    f"Student {student.email} uploaded payment proof for "
                    f"{locked.get_purpose_display()} ({target_label}, Amount: {locked.amount}, "
                    f"Ref: {locked.transaction_reference or 'N/A'})."
                )
                transaction.on_commit(
                    lambda: [
                        send_transactional_email_task.delay(subject, body, email)
                        for email in admin_emails
                    ]
                )
            return locked

    @staticmethod
    def approve_payment(
        payment: CertificatePayment, admin_user, remarks="", request=None
    ) -> CertificatePayment:
        with transaction.atomic():
            locked = CertificatePayment.objects.select_for_update().select_related(
                "certificate", "course", "enrollment", "student"
            ).get(pk=payment.pk)
            if locked.status == "approved":
                raise ValidationError("Payment has already been approved.")
            if locked.status != "under_review" or not locked.receipts.exists():
                raise ValidationError(
                    "Payment must have an uploaded receipt under review before approval."
                )
            if (
                locked.purpose == "certificate"
                and locked.certificate_id
                and CertificatePayment.objects.filter(
                    certificate_id=locked.certificate_id, status="approved"
                )
                .exclude(pk=locked.pk)
                .exists()
            ):
                raise ValidationError("Another approved payment already exists for this certificate.")

            locked.status = "approved"
            locked.verified_by = admin_user
            locked.verified_at = timezone.now()
            locked.admin_remarks = remarks
            locked.save(
                update_fields=[
                    "status",
                    "verified_by",
                    "verified_at",
                    "admin_remarks",
                    "updated_at",
                ]
            )

            if locked.purpose == "certificate" and locked.certificate_id:
                cert = Certificate.objects.select_for_update().get(pk=locked.certificate_id)
                cert.status = "issued"
                cert.email_sent_status = "queued"
                cert.save(update_fields=["status", "email_sent_status", "updated_at"])
                cert_id = str(cert.id)
                transaction.on_commit(
                    lambda: generate_and_email_certificate_task.delay(cert_id)
                )
                action_name = "CERTIFICATE_PAYMENT_APPROVED"
            elif locked.purpose == "missed_class_fee":
                locked.attendance_records.filter(status="absent").update(
                    status="makeup_unlocked",
                    fee_required=False,
                    notes="Make-up unlocked after 25% fee verification.",
                )
                action_name = "MISSED_CLASS_FEE_APPROVED"
            else:
                if locked.course_id:
                    enrollment, _ = Enrollment.objects.get_or_create(
                        student=locked.student,
                        course=locked.course,
                        defaults={"status": "active", "payment_gateway": "manual"},
                    )
                    if enrollment.status != "completed":
                        enrollment.status = "active"
                        enrollment.approved_by = admin_user
                        enrollment.approved_at = timezone.now()
                        enrollment.save(update_fields=["status", "approved_by", "approved_at", "updated_at"])
                action_name = "COURSE_TUITION_PAYMENT_APPROVED"

            AuditService.log(
                action=action_name,
                actor=admin_user,
                target_type="CertificatePayment",
                target_id=str(locked.id),
                request=request,
                metadata={
                    "purpose": locked.purpose,
                    "student_email": locked.student.email,
                    "amount": str(locked.amount),
                    "remarks": remarks,
                },
            )
            return locked

    @staticmethod
    def reject_payment(
        payment: CertificatePayment, admin_user, remarks="", request=None
    ) -> CertificatePayment:
        if not (remarks or "").strip():
            raise ValidationError({"remarks": "A rejection reason is required."})

        with transaction.atomic():
            locked = CertificatePayment.objects.select_for_update().select_related(
                "certificate", "course", "student"
            ).get(pk=payment.pk)
            if locked.status == "approved":
                raise ValidationError("Approved payments cannot be rejected.")
            if locked.status == "rejected":
                raise ValidationError("Payment has already been rejected.")

            locked.status = "rejected"
            locked.verified_by = admin_user
            locked.verified_at = timezone.now()
            locked.admin_remarks = remarks.strip()
            locked.save(
                update_fields=[
                    "status",
                    "verified_by",
                    "verified_at",
                    "admin_remarks",
                    "updated_at",
                ]
            )

            target_label = locked.course.title if locked.course_id else str(locked.id)
            if locked.purpose == "certificate" and locked.certificate_id:
                cert = Certificate.objects.select_for_update().get(pk=locked.certificate_id)
                cert.status = "eligible_unpaid"
                cert.save(update_fields=["status", "updated_at"])
                target_label = cert.certificate_id

            AuditService.log(
                action="PAYMENT_REJECTED",
                actor=admin_user,
                target_type="CertificatePayment",
                target_id=str(locked.id),
                request=request,
                metadata={
                    "purpose": locked.purpose,
                    "target": target_label,
                    "student_email": locked.student.email,
                    "reason": locked.admin_remarks,
                },
            )
            student_email = locked.student.email
            subject = f"TECH565 {locked.get_purpose_display()} Rejected ({target_label})"
            body = (
                f"Your payment receipt for {locked.get_purpose_display()} ({target_label}) was rejected. "
                f"Reason: {locked.admin_remarks}. Please upload a valid receipt."
            )
            transaction.on_commit(
                lambda: send_transactional_email_task.delay(subject, body, student_email)
            )
            return locked

    @staticmethod
    def initialize_gateway_checkout(
        student,
        gateway: str,
        course_id,
        purpose: str = "certificate",
        callback_url: str = "",
        request=None,
    ) -> CertificatePayment:
        course = Course.objects.filter(id=course_id).first()
        if not course:
            raise ValidationError({"course_id": "Course not found."})

        certificate = None
        if purpose == "certificate":
            settings_obj = PaymentSettings.get_settings()
            if settings_obj.certificate_fee <= 0:
                raise ValidationError(
                    "Certificate fee has not been configured by the administrator yet."
                )
            certificate = CertificateService.ensure_eligible_certificate(student, course)
            if (
                certificate.status == "issued"
                or CertificatePayment.objects.filter(
                    certificate=certificate, status="approved"
                ).exists()
            ):
                raise ValidationError("Certificate payment has already been approved.")
            amount = settings_obj.certificate_fee
        else:
            if not course.price or course.price <= 0:
                raise ValidationError("This course is free and does not require tuition checkout.")
            amount = course.price

        reference = f"TECH565-{gateway[:3].upper()}-{uuid.uuid4().hex[:12].upper()}"
        metadata = {
            "student_id": str(student.id),
            "course_id": str(course.id),
            "purpose": purpose,
        }
        if gateway == "paystack":
            init_data = PaystackGatewayClient.initialize_transaction(
                email=student.email,
                amount_ngn=amount,
                reference=reference,
                callback_url=callback_url,
                metadata=metadata,
            )
        elif gateway == "flutterwave":
            init_data = FlutterwaveGatewayClient.initialize_transaction(
                email=student.email,
                customer_name=f"{student.first_name} {student.last_name}".strip(),
                amount_ngn=amount,
                reference=reference,
                callback_url=callback_url,
                metadata=metadata,
            )
        else:
            raise ValidationError({"gateway": "Unsupported payment gateway."})

        payment = CertificatePayment.objects.create(
            student=student,
            certificate=certificate,
            course=course,
            purpose=purpose,
            payment_gateway=gateway,
            gateway_reference=init_data.get("reference", reference),
            gateway_checkout_url=init_data.get("checkout_url", ""),
            amount=amount,
            transaction_reference=init_data.get("reference", reference),
            status="pending",
        )
        AuditService.log(
            action="GATEWAY_CHECKOUT_INITIALIZED",
            actor=student,
            target_type="CertificatePayment",
            target_id=str(payment.id),
            request=request,
            metadata={"gateway": gateway, "purpose": purpose, "reference": payment.gateway_reference},
        )
        return payment

    @staticmethod
    def process_gateway_webhook(
        gateway: str,
        raw_body: bytes,
        headers: dict,
        payload: dict,
        request=None,
    ) -> dict:
        if gateway == "paystack":
            sig = headers.get("X-Paystack-Signature") or headers.get("x-paystack-signature", "")
            if not PaystackGatewayClient.verify_webhook_signature(raw_body, sig):
                raise PermissionDenied("Invalid Paystack webhook signature.")
            if payload.get("event") != "charge.success":
                return {"processed": False, "reason": "ignored_event"}
            data = payload.get("data") or {}
            reference = str(data.get("reference") or "")
            paid_amount = Decimal(str(data.get("amount") or 0)) / Decimal("100")
        elif gateway == "flutterwave":
            verif_hash = headers.get("verif-hash") or headers.get("Verif-Hash", "")
            if not FlutterwaveGatewayClient.verify_webhook_hash(verif_hash):
                raise PermissionDenied("Invalid Flutterwave webhook hash.")
            data = payload.get("data") or {}
            if payload.get("event") != "charge.completed" or data.get("status") != "successful":
                return {"processed": False, "reason": "ignored_event"}
            reference = str(data.get("tx_ref") or "")
            paid_amount = Decimal(str(data.get("amount") or 0))
        else:
            raise ValidationError("Unsupported payment gateway.")

        if not reference:
            return {"processed": False, "reason": "missing_reference"}

        with transaction.atomic():
            locked = (
                CertificatePayment.objects.select_for_update()
                .select_related("certificate", "course", "student")
                .filter(gateway_reference=reference, payment_gateway=gateway)
                .first()
            )
            if not locked:
                return {"processed": False, "reason": "reference_not_found"}
            if locked.status == "approved":
                return {"processed": True, "already_approved": True, "payment_id": str(locked.id)}
            if paid_amount < locked.amount:
                raise ValidationError("Webhook settled amount is less than expected payment amount.")

            locked.status = "approved"
            locked.verified_at = timezone.now()
            locked.admin_remarks = f"Auto-verified via {gateway} webhook"
            locked.save(update_fields=["status", "verified_at", "admin_remarks", "updated_at"])

            if locked.purpose == "certificate" and locked.certificate_id:
                cert = Certificate.objects.select_for_update().get(pk=locked.certificate_id)
                cert.status = "issued"
                cert.email_sent_status = "queued"
                cert.save(update_fields=["status", "email_sent_status", "updated_at"])
                cert_id = str(cert.id)
                transaction.on_commit(
                    lambda: generate_and_email_certificate_task.delay(cert_id)
                )
            elif locked.purpose == "course" and locked.course_id:
                enrollment, _ = Enrollment.objects.get_or_create(
                    student=locked.student,
                    course=locked.course,
                    defaults={
                        "status": "active",
                        "payment_gateway": gateway,
                        "payment_reference": reference,
                    },
                )
                if enrollment.status != "completed":
                    enrollment.status = "active"
                    enrollment.payment_gateway = gateway
                    enrollment.payment_reference = reference
                    enrollment.save(update_fields=["status", "payment_gateway", "payment_reference", "updated_at"])

            AuditService.log(
                action="GATEWAY_WEBHOOK_PAYMENT_APPROVED",
                actor=locked.student,
                target_type="CertificatePayment",
                target_id=str(locked.id),
                request=request,
                metadata={"gateway": gateway, "reference": reference, "amount": str(paid_amount)},
            )
            return {"processed": True, "already_approved": False, "payment_id": str(locked.id)}
