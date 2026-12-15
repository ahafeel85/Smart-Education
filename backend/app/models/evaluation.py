"""Domain model for examination evaluation records."""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class EvaluationModel:
    id: str
    student_id: str
    subject: str
    topic: str
    question_text: str
    ai_total_marks: float
    final_total_marks: float
    maximum_marks: float
    percentage: float
    grade: str
    evaluation_status: str = "provisional"
    requires_teacher_review: bool = True
    correct_points: List[str] = field(default_factory=list)
    missing_points: List[str] = field(default_factory=list)
    incorrect_points: List[str] = field(default_factory=list)
    marking_breakdown: List[Dict[str, Any]] = field(default_factory=list)
    reviewed_by: Optional[str] = None
