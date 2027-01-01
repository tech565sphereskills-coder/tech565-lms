from django.urls import path
from .views import (
    AdminBroadcastNotificationView,
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationMarkReadView,
)

urlpatterns = [
    path("notifications/", NotificationListView.as_view(), name="notification-list"),
    path("notifications/<uuid:pk>/read/", NotificationMarkReadView.as_view(), name="notification-mark-read"),
    path("notifications/read-all/", NotificationMarkAllReadView.as_view(), name="notification-mark-all-read"),
    path("admin/notifications/broadcast/", AdminBroadcastNotificationView.as_view(), name="admin-notification-broadcast"),
]
