"""Flagship AI Examination Evaluation service."""

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import Depends
from pydantic import ValidationError

from app.core.exceptions import (
    AuthorizationError,
    EduMindException,
    ExternalServiceError,
    NotFoundError,
)
from app.schemas.evaluation import EvaluationOutput, TeacherReviewRequest
from app.services.gemini_service import GeminiService, get_gemini_service
from app.services.ocr_service import DocumentExtractionResult, OCRService, get_ocr_service
from app.services.supabase_service import SupabaseService, get_supabase_service
from app.utils.response_formatter import compute_grade

logger = logging.getLogger("edumind.evaluation")

EVALUATOR_SYSTEM_PROMPT = """You are an expert academic examiner for EduMind AI+.
Evaluate descriptive student answers semantically against the model answer and marking rubric.
Rules:
1. Accept semantically equivalent correct explanations — do not require exact keyword matching.
2. Never award marks for irrelevant, off-topic, or fabricated content.
3. Never exceed maximum_marks or any individual rubric criterion's max_marks.
4. Always return a single valid JSON object matching the exact schema requested.
5. Set requires_teacher_review to true (all AI evaluations are provisional until teacher review).
"""


class EvaluationService:
    def __init__(
        self,
        gemini: GeminiService,
        supabase: SupabaseService,
        ocr: OCRService,
    ) -> None:
        self.gemini = gemini
        self.supabase = supabase
        self.ocr = ocr

    def evaluate_answer(
        self,
        *,
        student_id: str,
        subject: str,
        topic: str,
        academic_level: str,
        question: str,
        maximum_marks: float,
        model_answer: str,
        marking_rubric: str,
        student_answer: str,
        examination_id: Optional[str] = None,
        question_id: Optional[str] = None,
        upload_bytes: Optional[bytes] = None,
        upload_filename: Optional[str] = None,
        upload_kind: Optional[str] = None,
        upload_mime: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Run full pipeline: optional OCR & Storage -> Gemini evaluation -> Pydantic validation -> DB save."""
        if maximum_marks <= 0:
            raise EduMindException("maximum_marks must be greater than 0.")

        doc_result: Optional[DocumentExtractionResult] = None
        storage_path: Optional[str] = None

        if upload_bytes is not None and upload_kind is not None:
            doc_result = self.ocr.process_document(upload_bytes, upload_kind)
            if self.supabase.settings.is_supabase_configured:
                safe_name = upload_filename or f"submission.{upload_kind}"
                object_key = f"{student_id}/{uuid.uuid4().hex}_{safe_name}"
                storage_path = self.supabase.upload_file(
                    object_path=object_key,
                    raw_bytes=upload_bytes,
                    content_type=upload_mime or "application/octet-stream",
                )

        combined_answer = (student_answer or "").strip()
        extracted_text = doc_result.extracted_text if doc_result else None
        if extracted_text:
            combined_answer = (
                f"{combined_answer}\n\n{extracted_text}".strip()
                if combined_answer
                else extracted_text
            )

        # Deterministic handling for empty answers (never invent marks)
        if not combined_answer:
            validated = EvaluationOutput(
                total_marks=0.0,
                maximum_marks=maximum_marks,
                percentage=0.0,
                grade=compute_grade(0.0),
                correct_points=[],
                missing_points=["No answer text was provided or extracted."],
                incorrect_points=[],
                feedback=(
                    "No answer content was submitted. Please provide a written response "
                    "or upload a clearer image/PDF."
                ),
                improvement_suggestions=[
                    f"Review the core concepts of {topic} and attempt a structured response."
                ],
                recommended_topics=[topic],
                topic_performance=[
                    {"topic": topic, "score_percentage": 0.0, "status": "weak"}
                ],
                marking_breakdown=[],
                evaluation_confidence="high" if not doc_result else "low",
                requires_teacher_review=True,
            )
        else:
            prompt = f"""Evaluate the following student examination response.

Subject: {subject}
Topic: {topic}
Academic Level: {academic_level}
Maximum Marks: {maximum_marks}

Question:
{question}

Model Answer:
{model_answer}

Marking Rubric:
{marking_rubric}

Student Answer:
{combined_answer}

Return ONLY valid JSON with these exact keys:
{{
  "total_marks": <number between 0 and {maximum_marks}>,
  "maximum_marks": {maximum_marks},
  "percentage": <number between 0 and 100>,
  "grade": "<Outstanding|Excellent|Very Good|Good|Satisfactory|Needs Improvement>",
  "correct_points": ["..."],
  "missing_points": ["..."],
  "incorrect_points": ["..."],
  "feedback": "<constructive paragraph>",
  "improvement_suggestions": ["..."],
  "recommended_topics": ["..."],
  "topic_performance": [
    {{"topic": "{topic}", "score_percentage": <0-100>, "status": "<strong|developing|weak>"}}
  ],
  "marking_breakdown": [
    {{"criterion": "<name>", "awarded_marks": <number>, "max_marks": <number>, "justification": "<evidence>"}}
  ],
  "evaluation_confidence": "<low|medium|high>",
  "requires_teacher_review": true
}}"""
            raw_json = self.gemini.generate_json(
                prompt=prompt,
                system_instruction=EVALUATOR_SYSTEM_PROMPT,
                max_retries=2,
                temperature=0.1,
            )

            # Enforce strict maximum_marks & percentage consistency before validation
            raw_json["maximum_marks"] = maximum_marks
            raw_json["requires_teacher_review"] = True
            if doc_result and doc_result.warning:
                raw_json["evaluation_confidence"] = "low"

            try:
                validated = EvaluationOutput.model_validate(raw_json)
            except ValidationError as exc:
                logger.error("Evaluation JSON failed Pydantic validation: %s", exc)
                raise ExternalServiceError(
                    f"AI evaluation output failed schema validation: {exc.errors()[0]['msg']}",
                    status_code=502,
                ) from exc

        # Persist to Supabase
        answer_rows = self.supabase.insert(
            "student_answers",
            {
                "student_id": student_id,
                "examination_id": examination_id,
                "question_id": question_id,
                "original_answer": student_answer or None,
                "extracted_answer": extracted_text,
                "storage_path": storage_path,
                "file_mime_type": upload_mime,
                "ocr_confidence": doc_result.ocr_confidence if doc_result else None,
                "ocr_warning": doc_result.warning if doc_result else None,
            },
        )
        answer_id = answer_rows[0]["id"] if answer_rows else None

        eval_payload = {
            "student_id": student_id,
            "examination_id": examination_id,
            "question_id": question_id,
            "student_answer_id": answer_id,
            "subject": subject,
            "topic": topic,
            "question_text": question,
            "original_answer": student_answer or None,
            "extracted_answer": extracted_text,
            "ai_total_marks": validated.total_marks,
            "final_total_marks": validated.total_marks,
            "maximum_marks": validated.maximum_marks,
            "percentage": validated.percentage,
            "grade": validated.grade,
            "correct_points": validated.correct_points,
            "missing_points": validated.missing_points,
            "incorrect_points": validated.incorrect_points,
            "ai_feedback": validated.feedback,
            "final_feedback": validated.feedback,
            "improvement_suggestions": validated.improvement_suggestions,
            "recommended_topics": validated.recommended_topics,
            "topic_performance": [item.model_dump() for item in validated.topic_performance],
            "marking_breakdown": [item.model_dump() for item in validated.marking_breakdown],
            "evaluation_confidence": validated.evaluation_confidence,
            "requires_teacher_review": True,
            "evaluation_status": "provisional",
        }
        saved_rows = self.supabase.insert("evaluation_results", eval_payload)
        saved = saved_rows[0] if saved_rows else eval_payload

        return {
            "evaluation_id": saved.get("id"),
            "evaluation_status": saved.get("evaluation_status", "provisional"),
            "subject": subject,
            "topic": topic,
            "question_text": question,
            "model_answer": model_answer,
            "storage_path": storage_path,
            "ocr": (
                {
                    "extracted_text": doc_result.extracted_text,
                    "source_kind": doc_result.source_kind,
                    "page_count": doc_result.page_count,
                    "ocr_used": doc_result.ocr_used,
                    "ocr_confidence": doc_result.ocr_confidence,
                    "warning": doc_result.warning,
                }
                if doc_result
                else None
            ),
            "result": validated.model_dump(),
        }

    def list_results(self, current_user: Dict[str, Any]) -> list[Dict[str, Any]]:
        role = current_user["role"]
        if role == "student":
            return self.supabase.select(
                "evaluation_results",
                {
                    "student_id": f"eq.{current_user['id']}",
                    "order": "created_at.desc",
                    "select": "*",
                },
            )
        if role == "admin":
            return self.supabase.select(
                "evaluation_results",
                {"order": "created_at.desc", "select": "*"},
            )
        # Teacher: only students in authorized classes
        assignments = self.supabase.select(
            "teacher_assignments",
            {"teacher_id": f"eq.{current_user['id']}", "select": "class_id"},
        )
        class_ids = [a["class_id"] for a in assignments if a.get("class_id")]
        if not class_ids:
            return []
        memberships = self.supabase.select(
            "class_memberships",
            {"class_id": f"in.({','.join(class_ids)})", "select": "student_id"},
        )
        student_ids = list({m["student_id"] for m in memberships if m.get("student_id")})
        if not student_ids:
            return []
        return self.supabase.select(
            "evaluation_results",
            {
                "student_id": f"in.({','.join(student_ids)})",
                "order": "created_at.desc",
                "select": "*",
            },
        )

    def get_result(self, evaluation_id: str, current_user: Dict[str, Any]) -> Dict[str, Any]:
        rows = self.supabase.select(
            "evaluation_results",
            {"id": f"eq.{evaluation_id}", "select": "*"},
        )
        if not rows:
            raise NotFoundError(f"Evaluation '{evaluation_id}' not found.")
        record = rows[0]

        role = current_user["role"]
        if role == "student" and record["student_id"] != current_user["id"]:
            raise AuthorizationError("Students can only view their own evaluation results.")
        if role == "teacher" and not self.supabase.is_teacher_authorized_for_student(
            current_user["id"], record["student_id"]
        ):
            raise AuthorizationError("Teacher is not authorized for this student's class.")
        return record

    def review_result(
        self,
        evaluation_id: str,
        review: TeacherReviewRequest,
        current_user: Dict[str, Any],
    ) -> Dict[str, Any]:
        if current_user["role"] not in {"teacher", "admin"}:
            raise AuthorizationError("Only teachers or admins can review evaluations.")

        existing = self.get_result(evaluation_id, current_user)
        max_marks = float(existing["maximum_marks"])
        if review.final_total_marks > max_marks:
            raise EduMindException(
                f"final_total_marks ({review.final_total_marks}) cannot exceed maximum_marks ({max_marks})."
            )

        percentage = round((review.final_total_marks / max_marks) * 100.0, 2)
        updated_rows = self.supabase.update(
            "evaluation_results",
            {"id": f"eq.{evaluation_id}"},
            {
                "final_total_marks": review.final_total_marks,
                "percentage": percentage,
                "grade": compute_grade(percentage),
                "final_feedback": review.final_feedback,
                "evaluation_status": review.evaluation_status,
                "teacher_comments": review.teacher_comments,
                "reviewed_by": current_user["id"],
                "reviewed_at": datetime.now(timezone.utc).isoformat(),
                "requires_teacher_review": False,
            },
        )
        return updated_rows[0] if updated_rows else existing


def get_evaluation_service(
    gemini: GeminiService = Depends(get_gemini_service),
    supabase: SupabaseService = Depends(get_supabase_service),
    ocr: OCRService = Depends(get_ocr_service),
) -> EvaluationService:
    return EvaluationService(gemini=gemini, supabase=supabase, ocr=ocr)
