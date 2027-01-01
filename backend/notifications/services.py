from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from accounts.tasks import send_transactional_email_task
from audit_logs.services import AuditService
from enrollments.models import Enrollment
from .models import Notification

User = get_user_model()


class NotificationService:
    @staticmethod
    def notify(
        recipient,
        title: str,
        message: str,
        notification_type: str = "system",
        action_url: str = "",
        metadata: dict | None = None,
        send_email: bool = False,
    ) -> Notification:
        notif = Notification.objects.create(
            recipient=recipient,
            title=title,
            message=message,
            notification_type=notification_type,
            action_url=action_url,
            metadata=metadata or {},
        )
        if send_email and recipient.email:
            email_addr = recipient.email
            transaction.on_commit(
                lambda: send_transactional_email_task.delay(
                    f"TECH565 — {title}", message, email_addr
                )
            )
        return notif

    @staticmethod
    def mark_read(notification: Notification, user) -> Notification:
        if notification.recipient_id != user.id:
            raise PermissionDenied("You cannot modify another user's notification.")
        if not notification.is_read:
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save(update_fields=["is_read", "read_at", "updated_at"])
        return notification

    @staticmethod
    def mark_all_read(user) -> int:
        return Notification.objects.filter(recipient=user, is_read=False).update(
            is_read=True,
            read_at=timezone.now(),
        )

    @staticmethod
    def broadcast(
        actor,
        title: str,
        message: str,
        notification_type: str = "system",
        recipient_id=None,
        role: str | None = None,
        course_id=None,
        send_email: bool = False,
        request=None,
    ) -> int:
        if recipient_id:
            users = list(User.objects.filter(id=recipient_id, is_active=True))
        elif course_id:
            user_ids = Enrollment.objects.filter(
                course_id=course_id, status__in=("approved", "active", "completed")
            ).values_list("student_id", flat=True)
            users = list(User.objects.filter(id__in=user_ids, is_active=True))
        elif role:
            users = list(User.objects.filter(role=role, is_active=True))
        else:
            users = list(User.objects.filter(is_active=True))

        if not users:
            raise ValidationError("No active recipients matched the target filter.")

        objects = [
            Notification(
                recipient=u,
                title=title,
                message=message,
                notification_type=notification_type,
            )
            for u in users
        ]
        Notification.objects.bulk_create(objects)

        if send_email:
            emails = [u.email for u in users if u.email]
            transaction.on_commit(
                lambda: [
                    send_transactional_email_task.delay(f"TECH565 — {title}", message, e)
                    for e in emails
                ]
            )

        AuditService.log(
            action="ADMIN_NOTIFICATION_BROADCAST",
            actor=actor,
            target_type="Notification",
            target_id=str(recipient_id or course_id or role or "all"),
            request=request,
            metadata={"recipient_count": len(objects), "type": notification_type},
        )
        return len(objects)
