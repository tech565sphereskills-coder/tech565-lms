from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from courses.models import Course
from enrollments.models import Enrollment
from notifications.services import NotificationService
from .models import Conversation, Message

User = get_user_model()
ACTIVE_ENROLLMENT_STATUSES = ("approved", "active", "completed")


class MessagingService:
    @staticmethod
    def assert_can_message(sender, recipient, course: Course | None = None) -> None:
        if sender.id == recipient.id:
            raise ValidationError("You cannot send a message to yourself.")
        if not recipient.is_active:
            raise ValidationError("Recipient account is not active.")

        if sender.role == "admin" or sender.is_superuser:
            return

        if sender.role == "student":
            if recipient.role == "admin":
                return
            if recipient.role != "instructor":
                raise PermissionDenied(
                    "Students may only message instructors of their enrolled courses or administrators."
                )
            qs = Enrollment.objects.filter(
                student=sender,
                course__instructor=recipient,
                status__in=ACTIVE_ENROLLMENT_STATUSES,
            )
            if course is not None:
                qs = qs.filter(course=course)
            if not qs.exists():
                raise PermissionDenied(
                    "You may only message instructors of courses in which you hold an active enrollment."
                )
            return

        if sender.role == "instructor":
            if recipient.role in ("admin", "instructor"):
                return
            if recipient.role == "student":
                qs = Enrollment.objects.filter(
                    student=recipient,
                    course__instructor=sender,
                    status__in=ACTIVE_ENROLLMENT_STATUSES,
                )
                if course is not None:
                    qs = qs.filter(course=course)
                if not qs.exists():
                    raise PermissionDenied(
                        "Instructors may only message students enrolled in their assigned courses."
                    )
                return

        raise PermissionDenied("You do not have permission to message this user.")

    @staticmethod
    def send_message(
        sender,
        body: str,
        recipient_id=None,
        conversation_id=None,
        course_id=None,
        subject: str = "",
    ) -> Message:
        course = None
        if course_id:
            course = Course.objects.filter(id=course_id).first()
            if not course:
                raise ValidationError({"course_id": "Course not found."})

        with transaction.atomic():
            if conversation_id:
                conv = Conversation.objects.select_for_update().filter(id=conversation_id).first()
                if not conv:
                    raise ValidationError({"conversation_id": "Conversation not found."})
                if not conv.participants.filter(id=sender.id).exists():
                    raise PermissionDenied("You are not a participant of this conversation.")
            else:
                recipient = User.objects.filter(id=recipient_id).first()
                if not recipient:
                    raise ValidationError({"recipient_id": "Recipient not found."})
                MessagingService.assert_can_message(sender, recipient, course=course)

                conv = (
                    Conversation.objects.filter(participants=sender, course=course)
                    .filter(participants=recipient)
                    .first()
                )
                if not conv:
                    conv = Conversation.objects.create(
                        subject=subject.strip() or (course.title if course else "Direct Message"),
                        course=course,
                    )
                    conv.participants.add(sender, recipient)

            now = timezone.now()
            msg = Message.objects.create(
                conversation=conv,
                sender=sender,
                body=body.strip(),
            )
            conv.last_message_at = now
            conv.save(update_fields=["last_message_at", "updated_at"])

            for other in conv.participants.exclude(id=sender.id):
                NotificationService.notify(
                    recipient=other,
                    title=f"New message from {sender.first_name} {sender.last_name}".strip(),
                    message=msg.body[:240],
                    notification_type="message",
                    metadata={"conversation_id": str(conv.id)},
                )
            return msg

    @staticmethod
    def get_participant_conversation(user, conversation: Conversation) -> Conversation:
        if not conversation.participants.filter(id=user.id).exists():
            raise PermissionDenied("You do not have permission to access this conversation.")
        conversation.messages.filter(is_read=False).exclude(sender=user).update(is_read=True)
        return conversation
