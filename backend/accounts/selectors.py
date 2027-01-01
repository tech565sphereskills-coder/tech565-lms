from .models import User


class UserSelector:
    @staticmethod
    def get_by_email(email: str) -> User | None:
        return User.objects.filter(email__iexact=email.strip()).first()

    @staticmethod
    def list_for_actor(actor: User, role_filter: str | None = None):
        qs = User.objects.all()
        if actor.role != "admin" and not actor.is_superuser:
            return qs.filter(role="student")
        if role_filter in ("student", "instructor", "admin"):
            qs = qs.filter(role=role_filter)
        return qs
