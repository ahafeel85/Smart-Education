"""Domain models for personalized learning roadmaps and tasks."""

from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class RoadmapTaskModel:
    id: str
    roadmap_id: str
    student_id: str
    week_number: int
    title: str
    estimated_minutes: int = 30
    priority: str = "medium"
    status: str = "pending"
    topic: Optional[str] = None


@dataclass
class LearningRoadmapModel:
    id: str
    student_id: str
    title: str
    goal: str
    weekly_hours: float = 5.0
    overall_progress: float = 0.0
    tasks: List[RoadmapTaskModel] = field(default_factory=list)
