from celery import shared_task
from django.contrib.auth import get_user_model
from .services import NotificationService

User = get_user_model()


@shared_task(name="notifications.dispatch_notification")
def dispatch_notification_task(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str = "system",
    action_url: str = "",
    send_email: bool = False,
):
    recipient = User.objects.filter(pk=recipient_id, is_active=True).first()
    if not recipient:
        return {"status": "skipped", "reason": "recipient_not_found"}
    notif = NotificationService.notify(
        recipient=recipient,
        title=title,
        message=message,
        notification_type=notification_type,
        action_url=action_url,
        send_email=send_email,
    )
    return {"status": "created", "notification_id": str(notif.id)}
