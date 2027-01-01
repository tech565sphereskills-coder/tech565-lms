"""Reusable file upload security validators (size, extension, and content type)."""
from pathlib import Path
from django.core.exceptions import ValidationError

MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

ALLOWED_RECEIPT_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}
ALLOWED_RECEIPT_CONTENT_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/pdf",
}


def validate_file_upload(
    file_obj,
    *,
    allowed_extensions: set[str],
    allowed_content_types: set[str] | None = None,
    max_size_bytes: int = MAX_UPLOAD_SIZE_BYTES,
) -> None:
    """Validate uploaded file size, extension, and reported MIME content type."""
    if file_obj is None:
        return
    if getattr(file_obj, "size", 0) > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        raise ValidationError(f"File size must not exceed {max_mb:.0f} MB.")

    ext = Path(getattr(file_obj, "name", "")).suffix.lower()
    if ext not in allowed_extensions:
        allowed_str = ", ".join(sorted(allowed_extensions))
        raise ValidationError(
            f"Unsupported file type '{ext or 'unknown'}'. Allowed types: {allowed_str}."
        )

    content_type = (getattr(file_obj, "content_type", "") or "").lower()
    if allowed_content_types and content_type and content_type not in allowed_content_types:
        raise ValidationError(
            f"Unsupported file content type '{content_type}'."
        )


def validate_receipt_upload(file_obj) -> None:
    """Strict validator for payment receipt images and PDFs (max 5 MB)."""
    validate_file_upload(
        file_obj,
        allowed_extensions=ALLOWED_RECEIPT_EXTENSIONS,
        allowed_content_types=ALLOWED_RECEIPT_CONTENT_TYPES,
        max_size_bytes=MAX_UPLOAD_SIZE_BYTES,
    )
