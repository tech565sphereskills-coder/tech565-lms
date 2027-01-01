from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CurrentUserView,
    LoginAliasView,
    LoginView,
    LogoutView,
    PasswordChangeView,
    PasswordResetAliasView,
    PasswordResetConfirmAliasView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    VerifyEmailView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth_register"),
    path("login/", LoginView.as_view(), name="auth_login"),
    path("token/", LoginAliasView.as_view(), name="auth_token_alias"),
    path("logout/", LogoutView.as_view(), name="auth_logout"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("verify-email/", VerifyEmailView.as_view(), name="auth_verify_email"),
    path("password/reset/", PasswordResetRequestView.as_view(), name="auth_password_reset"),
    path("password-reset/", PasswordResetAliasView.as_view(), name="auth_password_reset_alias"),
    path(
        "password/reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="auth_password_reset_confirm",
    ),
    path(
        "password-reset/confirm/",
        PasswordResetConfirmAliasView.as_view(),
        name="auth_password_reset_confirm_alias",
    ),
    path("password/change/", PasswordChangeView.as_view(), name="auth_password_change"),
    path("me/", CurrentUserView.as_view(), name="auth_me"),
]
