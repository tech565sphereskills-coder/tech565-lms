from audit_logs.services import AuditService
from .models import StudentProfile


class StudentProfileService:
    @staticmethod
    def get_or_create_profile(user) -> StudentProfile:
        profile, _ = StudentProfile.objects.get_or_create(
            user=user,
            defaults={
                "learning_preference": user.learning_preference,
                "skill_level": user.skill_level,
            },
        )
        return profile

    @staticmethod
    def update_profile(user, validated_data: dict, request=None) -> StudentProfile:
        profile = StudentProfileService.get_or_create_profile(user)
        user_data = validated_data.pop("user", {})

        user_dirty = []
        for field in ("first_name", "last_name", "phone_number"):
            if field in user_data:
                setattr(user, field, user_data[field])
                user_dirty.append(field)

        if "learning_preference" in validated_data:
            profile.learning_preference = validated_data["learning_preference"]
            user.learning_preference = validated_data["learning_preference"]
            user_dirty.append("learning_preference")
        if "skill_level" in validated_data:
            profile.skill_level = validated_data["skill_level"]
            user.skill_level = validated_data["skill_level"]
            user_dirty.append("skill_level")
        for field in ("selected_course_slug", "bio", "location"):
            if field in validated_data:
                setattr(profile, field, validated_data[field])

        if user_dirty:
            user.save(update_fields=user_dirty)
        profile.save()

        AuditService.log(
            action="STUDENT_PROFILE_UPDATED",
            actor=user,
            target_type="StudentProfile",
            target_id=str(profile.id),
            request=request,
        )
        return profile
