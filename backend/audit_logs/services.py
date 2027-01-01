from .models import AuditLog


def _extract_ip(request) -> str | None:
    if not request:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


class AuditService:
    @staticmethod
    def log(
        action: str,
        actor=None,
        target_type: str = "",
        target_id: str = "",
        request=None,
        metadata: dict | None = None,
    ) -> AuditLog:
        return AuditLog.objects.create(
            actor=actor if (actor and getattr(actor, "is_authenticated", False)) else actor if getattr(actor, "pk", None) else None,
            action=action,
            target_type=target_type,
            target_id=str(target_id or ""),
            ip_address=_extract_ip(request),
            metadata=metadata or {},
        )
