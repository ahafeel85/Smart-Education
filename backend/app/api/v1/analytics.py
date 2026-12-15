"""AI Weakness Detector & Student Performance Analytics API endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user, rate_limiter
from app.services.analytics_service import AnalyticsService, get_analytics_service
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/analytics",
    tags=["AI Weakness Detector & Analytics"],
    dependencies=[Depends(rate_limiter)],
)


@router.get("/student")
def get_my_analytics(
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
) -> Dict[str, Any]:
    data = service.get_student_analytics(current_user["id"], current_user)
    return success_response(data.model_dump())


@router.get("/student/{student_id}")
def get_student_analytics_by_id(
    student_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
) -> Dict[str, Any]:
    data = service.get_student_analytics(student_id, current_user)
    return success_response(data.model_dump())


@router.get("/subjects")
def get_subject_analytics(
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
) -> Dict[str, Any]:
    data = service.get_student_analytics(current_user["id"], current_user)
    return success_response([s.model_dump() for s in data.subject_averages])


@router.get("/topics")
def get_topic_analytics(
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
) -> Dict[str, Any]:
    data = service.get_student_analytics(current_user["id"], current_user)
    return success_response([t.model_dump() for t in data.topic_averages])
