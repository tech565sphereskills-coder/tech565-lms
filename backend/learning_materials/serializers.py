from pathlib import Path
from rest_framework import serializers
from .models import LearningMaterial

ALLOWED_MATERIAL_EXTENSIONS = {
    ".pdf",
    ".zip",
    ".txt",
    ".md",
    ".py",
    ".js",
    ".ts",
    ".pptx",
    ".docx",
}
MAX_MATERIAL_SIZE_BYTES = 25 * 1024 * 1024


class LearningMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningMaterial
        fields = [
            "id",
            "lesson",
            "title",
            "file_type",
            "file",
            "external_url",
            "size_label",
            "uploaded_by",
            "created_at",
        ]
        read_only_fields = ["id", "uploaded_by", "created_at"]

    def validate_file(self, value):
        if not value:
            return value
        ext = Path(value.name).suffix.lower()
        if ext not in ALLOWED_MATERIAL_EXTENSIONS:
            raise serializers.ValidationError(
                f"Unsupported file extension '{ext}'."
            )
        if value.size > MAX_MATERIAL_SIZE_BYTES:
            raise serializers.ValidationError("Material file exceeds 25MB size limit.")
        return value
