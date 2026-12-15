"""Flagship AI Examination Evaluator API endpoints."""

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.config import Settings, get_settings
from app.core.dependencies import get_current_user, rate_limiter, require_roles
from app.core.exceptions import NotFoundError
from app.schemas.evaluation import TeacherReviewRequest
from app.services.evaluation_service import EvaluationService, get_evaluation_service
from app.services.supabase_service import SupabaseService, get_supabase_service
from app.utils.file_validation import validate_upload_file
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/exams",
    tags=["AI Examination Evaluator"],
    dependencies=[Depends(rate_limiter)],
)


@router.post("/evaluate")
async def evaluate_examination_answer(
    subject: str = Form(...),
    topic: str = Form(...),
    question: str = Form(...),
    maximum_marks: float = Form(...),
    model_answer: str = Form(...),
    marking_rubric: str = Form(...),
    academic_level: str = Form(default="Secondary"),
    student_answer: str = Form(default=""),
    examination_id: Optional[str] = Form(default=None),
    question_id: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: EvaluationService = Depends(get_evaluation_service),
) -> Dict[str, Any]:
    """Evaluate a descriptive student answer (typed text and/or uploaded image/PDF).

    Security: Authenticated student_id is ALWAYS derived from verified JWT.
    """
    upload_bytes = None
    upload_filename = None
    upload_kind = None
    upload_mime = None

    if file is not None:
        upload_bytes, upload_filename, upload_kind = await validate_upload_file(
            file, max_bytes=settings.max_upload_bytes
        )
        upload_mime = file.content_type

    data = service.evaluate_answer(
        student_id=current_user["id"],
        subject=subject,
        topic=topic,
        academic_level=academic_level,
        question=question,
        maximum_marks=maximum_marks,
        model_answer=model_answer,
        marking_rubric=marking_rubric,
        student_answer=student_answer,
        examination_id=examination_id,
        question_id=question_id,
        upload_bytes=upload_bytes,
        upload_filename=upload_filename,
        upload_kind=upload_kind,
        upload_mime=upload_mime,
    )
    return success_response(data, message="Evaluation completed (provisional pending teacher review).")


@router.get("/results")
def list_evaluation_results(
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: EvaluationService = Depends(get_evaluation_service),
) -> Dict[str, Any]:
    rows = service.list_results(current_user)
    return success_response(rows)


@router.get("/results/{evaluation_id}")
def get_evaluation_result(
    evaluation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: EvaluationService = Depends(get_evaluation_service),
) -> Dict[str, Any]:
    record = service.get_result(evaluation_id, current_user)
    return success_response(record)


@router.patch("/results/{evaluation_id}/review")
def review_evaluation_result(
    evaluation_id: str,
    payload: TeacherReviewRequest,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    service: EvaluationService = Depends(get_evaluation_service),
) -> Dict[str, Any]:
    updated = service.review_result(evaluation_id, payload, current_user)
    return success_response(updated, message="Teacher review saved.")


@router.get("/results/{evaluation_id}/attachment")
def get_evaluation_attachment_signed_url(
    evaluation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: EvaluationService = Depends(get_evaluation_service),
    supabase: SupabaseService = Depends(get_supabase_service),
) -> Dict[str, Any]:
    """Return a short-lived signed download URL for a private exam submission file.

    Strictly enforces authorization: students may only access their own submissions,
    teachers only submissions from their assigned classes, and admins all submissions.
    """
    record = service.get_result(evaluation_id, current_user)
    answer_id = record.get("student_answer_id")
    storage_path = None
    if answer_id:
        answers = supabase.select(
            "student_answers", {"id": f"eq.{answer_id}", "select": "id,storage_path"}
        )
        if answers:
            storage_path = answers[0].get("storage_path")
    if not storage_path:
        raise NotFoundError("No uploaded document attachment found for this evaluation.")

    signed_url = supabase.create_signed_download_url(storage_path, expires_in=300)
    return success_response(
        {
            "evaluation_id": evaluation_id,
            "storage_path": storage_path,
            "signed_url": signed_url,
            "expires_in_seconds": 300,
        }
    )
