from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from audit_logs.services import AuditService
from curriculum.services import CurriculumService
from .models import Question, QuestionOption, QuestionTestCase


class QuestionBankService:
    @staticmethod
    @transaction.atomic
    def create_question(validated_data: dict, actor, request=None) -> Question:
        options_data = validated_data.pop("options", [])
        test_cases_data = validated_data.pop("test_cases", [])
        CurriculumService.assert_course_manage_permission(actor, validated_data["course"])

        is_ai = validated_data.get("is_ai_generated", False)
        approval_status = "pending" if is_ai else validated_data.get("approval_status", "approved")
        validated_data["approval_status"] = approval_status
        if approval_status == "approved":
            validated_data["approved_by"] = actor
            validated_data["approved_at"] = timezone.now()

        question = Question.objects.create(created_by=actor, **validated_data)

        for idx, opt in enumerate(options_data, start=1):
            QuestionOption.objects.create(
                question=question,
                label=opt["label"],
                is_correct=bool(opt.get("is_correct", False)),
                order=opt.get("order", idx),
            )
        for tc in test_cases_data:
            QuestionTestCase.objects.create(question=question, **tc)

        AuditService.log(
            action="QUESTION_CREATED",
            actor=actor,
            target_type="Question",
            target_id=str(question.id),
            request=request,
            metadata={"type": question.question_type, "ai": is_ai},
        )
        return question

    @staticmethod
    @transaction.atomic
    def update_question(question: Question, validated_data: dict, actor, request=None) -> Question:
        CurriculumService.assert_course_manage_permission(actor, question.course)
        options_data = validated_data.pop("options", None)
        test_cases_data = validated_data.pop("test_cases", None)

        for attr, val in validated_data.items():
            setattr(question, attr, val)
        question.save()

        if options_data is not None:
            question.options.all().delete()
            for idx, opt in enumerate(options_data, start=1):
                QuestionOption.objects.create(
                    question=question,
                    label=opt["label"],
                    is_correct=bool(opt.get("is_correct", False)),
                    order=opt.get("order", idx),
                )

        if test_cases_data is not None:
            question.test_cases.all().delete()
            for tc in test_cases_data:
                QuestionTestCase.objects.create(question=question, **tc)

        AuditService.log(
            action="QUESTION_UPDATED",
            actor=actor,
            target_type="Question",
            target_id=str(question.id),
            request=request,
        )
        return question

    @staticmethod
    @transaction.atomic
    def review_questions(question_ids: list, decision: str, actor, request=None) -> list[Question]:
        questions = list(Question.objects.select_related("course").filter(id__in=question_ids))
        updated = []
        now = timezone.now()
        for q in questions:
            CurriculumService.assert_course_manage_permission(actor, q.course)
            q.approval_status = decision
            q.approved_by = actor
            q.approved_at = now
            q.save(update_fields=["approval_status", "approved_by", "approved_at", "updated_at"])
            updated.append(q)

        if updated:
            AuditService.log(
                action=f"QUESTIONS_{decision.upper()}",
                actor=actor,
                target_type="QuestionBatch",
                target_id=",".join(str(q.id) for q in updated[:10]),
                request=request,
                metadata={"count": len(updated), "decision": decision},
            )
        return updated
