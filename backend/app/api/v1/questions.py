"""Teacher-only AI Question Paper Generator API endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends, status

from app.core.dependencies import rate_limiter, require_roles
from app.schemas.examination import QuestionPaperRequest
from app.services.question_service import QuestionService, get_question_service
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/questions",
    tags=["AI Question Paper Generator"],
    dependencies=[Depends(rate_limiter)],
)


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_question_paper(
    payload: QuestionPaperRequest,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    service: QuestionService = Depends(get_question_service),
) -> Dict[str, Any]:
    paper = service.generate_paper(payload, teacher_id=current_user["id"])
    return success_response(paper, message="Question paper generated and saved.")


@router.get("/papers")
def list_question_papers(
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    service: QuestionService = Depends(get_question_service),
) -> Dict[str, Any]:
    papers = service.list_papers(current_user)
    return success_response(papers)


@router.get("/papers/{paper_id}")
def get_question_paper(
    paper_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    service: QuestionService = Depends(get_question_service),
) -> Dict[str, Any]:
    paper = service.get_paper(paper_id, current_user)
    return success_response(paper)


@router.delete("/papers/{paper_id}")
def delete_question_paper(
    paper_id: str,
    current_user: Dict[str, Any] = Depends(require_roles("teacher", "admin")),
    service: QuestionService = Depends(get_question_service),
) -> Dict[str, Any]:
    service.delete_paper(paper_id, current_user)
    return success_response({"deleted": paper_id}, message="Question paper deleted.")
