"""Domain model for examinations and generated question papers."""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class ExaminationModel:
    id: str
    title: str
    subject: str
    created_by: str
    maximum_marks: float
    topic: Optional[str] = None
    academic_level: Optional[str] = None
    duration_minutes: int = 60
    questions: List[Dict[str, Any]] = field(default_factory=list)
