"""Personalized Learning Roadmap API endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user, rate_limiter
from app.schemas.roadmap import RoadmapGenerateRequest, RoadmapTaskUpdateRequest
from app.services.roadmap_service import RoadmapService, get_roadmap_service
from app.utils.response_formatter import success_response

router = APIRouter(
    prefix="/roadmap",
    tags=["Personalized Learning Roadmap"],
    dependencies=[Depends(rate_limiter)],
)


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_roadmap(
    payload: RoadmapGenerateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: RoadmapService = Depends(get_roadmap_service),
) -> Dict[str, Any]:
    roadmap = service.generate_roadmap(payload, current_user)
    return success_response(roadmap, message="Learning roadmap generated.")


@router.get("")
def list_roadmaps(
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: RoadmapService = Depends(get_roadmap_service),
) -> Dict[str, Any]:
    roadmaps = service.list_roadmaps(current_user)
    return success_response(roadmaps)


@router.get("/{roadmap_id}")
def get_roadmap(
    roadmap_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: RoadmapService = Depends(get_roadmap_service),
) -> Dict[str, Any]:
    roadmap = service.get_roadmap(roadmap_id, current_user)
    return success_response(roadmap)


@router.patch("/tasks/{task_id}")
def update_roadmap_task(
    task_id: str,
    payload: RoadmapTaskUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: RoadmapService = Depends(get_roadmap_service),
) -> Dict[str, Any]:
    updated = service.update_task_status(task_id, payload, current_user)
    return success_response(updated, message="Task status updated.")
