from django.urls import path
from .views import AdminContactDetailView, AdminContactListView, PublicContactCreateView

urlpatterns = [
    path("contact/", PublicContactCreateView.as_view(), name="public-contact"),
    path("admin/contact/", AdminContactListView.as_view(), name="admin-contact-list"),
    path("admin/contact/<uuid:pk>/", AdminContactDetailView.as_view(), name="admin-contact-detail"),
]
