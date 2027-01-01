from django.urls import path
from .views import AdminSiteSettingsView, PublicSiteSettingsView

urlpatterns = [
    path("site-settings/", PublicSiteSettingsView.as_view(), name="public-site-settings"),
    path("admin/site-settings/", AdminSiteSettingsView.as_view(), name="admin-site-settings"),
]
