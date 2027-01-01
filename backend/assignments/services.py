from django.db import transaction
from rest_framework.exceptions import PermissionDenied, ValidationError
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from question_bank.models import Question
from .models import Assignment, AssignmentQuestionLink


class AssignmentService:
    @staticmethod
    @transaction.atomic
    def create_assignment(validated_data: dict, actor, request=None) -> Assignment:
        question_ids = validated_data.pop("question_ids", [])
        course = validated_data["course"]
        CurriculumService.assert_course_manage_permission(actor, course)

        if validated_data.get("auto_publish_unreviewed_ai") and actor.role != "admin" and not actor.is_superuser:
            raise PermissionDenied(
                "Only administrators can enable auto-publishing of unreviewed AI questions."
            )

        requested_pub = validated_data.get("publication_status", "draft")
        if requested_pub == "published" and not question_ids:
            raise ValidationError(
                {"publication_status": "Cannot publish an assignment with zero linked questions."}
            )

        assignment = Assignment.objects.create(created_by=actor, **validated_data)
        if question_ids:
            AssignmentService.attach_questions(assignment, question_ids, actor=actor, request=request)
            if requested_pub == "published":
                AssignmentService.validate_publishable(assignment)

        AuditService.log(
            action="ASSIGNMENT_CREATED",
            actor=actor,
            target_type="Assignment",
            target_id=str(assignment.id),
            request=request,
            metadata={"course": str(course.id), "status": assignment.publication_status},
        )
        return assignment

    @staticmethod
    @transaction.atomic
    def attach_questions(
        assignment: Assignment, question_ids: list, actor, request=None
    ) -> Assignment:
        CurriculumService.assert_course_manage_permission(actor, assignment.course)
        questions = list(Question.objects.filter(id__in=question_ids))
        if len(questions) != len(set(question_ids)):
            raise ValidationError({"question_ids": "One or more question IDs do not exist."})

        q_map = {q.id: q for q in questions}
        next_order = assignment.question_links.count() + 1
        for qid in question_ids:
            q = q_map[qid]
            if q.course_id != assignment.course_id:
                raise ValidationError(
                    {"question_ids": f"Question {q.id} belongs to a different course."}
                )
            if (
                q.approval_status != "approved"
                and not assignment.auto_publish_unreviewed_ai
                and assignment.publication_status == "published"
            ):
                raise ValidationError(
                    {"question_ids": "Cannot attach unapproved AI questions to a published assignment."}
                )
            _, created = AssignmentQuestionLink.objects.get_or_create(
                assignment=assignment,
                question=q,
                defaults={"order": next_order},
            )
            if created:
                next_order += 1

        assignment.number_of_questions = assignment.question_links.count()
        assignment.save(update_fields=["number_of_questions", "updated_at"])
        AuditService.log(
            action="ASSIGNMENT_QUESTIONS_ATTACHED",
            actor=actor,
            target_type="Assignment",
            target_id=str(assignment.id),
            request=request,
            metadata={"linked_count": assignment.number_of_questions},
        )
        return assignment

    @staticmethod
    def validate_publishable(assignment: Assignment) -> None:
        links = assignment.question_links.select_related("question").all()
        if not links.exists():
            raise ValidationError(
                {"detail": "Attach at least one question before publishing an assignment."}
            )
        if not assignment.auto_publish_unreviewed_ai:
            unapproved = [
                str(link.question_id)
                for link in links
                if link.question.approval_status != "approved"
            ]
            if unapproved:
                raise ValidationError(
                    {
                        "detail": "Cannot publish assignment containing unapproved AI/pending questions.",
                        "unapproved_question_ids": unapproved,
                    }
                )

    @staticmethod
    @transaction.atomic
    def publish_assignment(assignment: Assignment, actor, request=None) -> Assignment:
        CurriculumService.assert_course_manage_permission(actor, assignment.course)
        AssignmentService.validate_publishable(assignment)
        assignment.publication_status = "published"
        assignment.save(update_fields=["publication_status", "updated_at"])
        AuditService.log(
            action="ASSIGNMENT_PUBLISHED",
            actor=actor,
            target_type="Assignment",
            target_id=str(assignment.id),
            request=request,
        )
        return assignment
