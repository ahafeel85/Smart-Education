"""Personalized Learning Roadmap Pydantic schemas."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class RoadmapGenerateRequest(BaseModel):
    goal: str = Field(min_length=3, max_length=300)
    academic_level: str = Field(default="Secondary", max_length=60)
    weekly_hours: float = Field(default=5.0, ge=1.0, le=30.0)
    focus_topics: Optional[List[str]] = None


class RoadmapTaskUpdateRequest(BaseModel):
    status: Literal["pending", "in_progress", "completed", "skipped"]


class RoadmapTaskOut(BaseModel):
    id: str
    roadmap_id: str
    week_number: int
    title: str
    topic: Optional[str] = None
    description: Optional[str] = None
    estimated_minutes: int
    priority: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "completed", "skipped"]
