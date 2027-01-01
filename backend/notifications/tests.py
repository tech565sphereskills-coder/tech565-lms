from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import User
from notifications.models import Notification
from notifications.services import NotificationService


class NotificationApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.notif@tech565.edu",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="User",
            role="admin",
        )
        self.stu_a = User.objects.create_user(
            email="stuA.notif@tech565.edu",
            password="StudPassword123!",
            first_name="Alice",
            last_name="One",
            role="student",
        )
        self.stu_b = User.objects.create_user(
            email="stuB.notif@tech565.edu",
            password="StudPassword123!",
            first_name="Bob",
            last_name="Two",
            role="student",
        )
        self.notif_a = NotificationService.notify(
            recipient=self.stu_a,
            title="Welcome",
            message="Course enrollment activated.",
            notification_type="enrollment",
        )

    def test_notification_privacy_mark_read_and_admin_broadcast(self):
        # Another student cannot mark stu_a's notification as read
        self.client.force_authenticate(user=self.stu_b)
        res_forbid = self.client.post(f"/api/v1/notifications/{self.notif_a.id}/read/")
        self.assertEqual(res_forbid.status_code, status.HTTP_403_FORBIDDEN)

        # Student sees only own notifications and marks read
        self.client.force_authenticate(user=self.stu_a)
        res_list = self.client.get("/api/v1/notifications/")
        self.assertEqual(res_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_list.data["results"]), 1)

        res_read = self.client.post(f"/api/v1/notifications/{self.notif_a.id}/read/")
        self.assertEqual(res_read.status_code, status.HTTP_200_OK)
        self.assertTrue(res_read.data["data"]["is_read"])

        # Admin broadcast creates notifications for all students
        self.client.force_authenticate(user=self.admin)
        res_bc = self.client.post(
            "/api/v1/admin/notifications/broadcast/",
            {
                "title": "Exam Window Open",
                "message": "Final exams are open this weekend.",
                "notification_type": "examination",
                "role": "student",
            },
            format="json",
        )
        self.assertEqual(res_bc.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Notification.objects.filter(recipient=self.stu_b).count(), 1)
