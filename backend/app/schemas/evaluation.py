"""AI Examination Evaluator Pydantic schemas (Flagship Module)."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, model_validator


class TopicPerformanceItem(BaseModel):
    topic: str
    score_percentage: float = Field(ge=0, le=100)
    status: Literal["strong", "developing", "weak"]


class MarkingBreakdownItem(BaseModel):
    criterion: str
    awarded_marks: float = Field(ge=0)
    max_marks: float = Field(gt=0)
    justification: str

    @model_validator(mode="after")
    def check_awarded_le_max(self) -> "MarkingBreakdownItem":
        if self.awarded_marks > self.max_marks:
            raise ValueError(
                f"awarded_marks ({self.awarded_marks}) cannot exceed max_marks ({self.max_marks})"
            )
        return self


class EvaluationOutput(BaseModel):
    total_marks: float = Field(ge=0)
    maximum_marks: float = Field(gt=0)
    percentage: float = Field(ge=0, le=100)
    grade: str
    correct_points: List[str] = Field(default_factory=list)
    missing_points: List[str] = Field(default_factory=list)
    incorrect_points: List[str] = Field(default_factory=list)
    feedback: str = ""
    improvement_suggestions: List[str] = Field(default_factory=list)
    recommended_topics: List[str] = Field(default_factory=list)
    topic_performance: List[TopicPerformanceItem] = Field(default_factory=list)
    marking_breakdown: List[MarkingBreakdownItem] = Field(default_factory=list)
    evaluation_confidence: Literal["low", "medium", "high"] = "medium"
    requires_teacher_review: bool = True

    @model_validator(mode="after")
    def validate_bounds(self) -> "EvaluationOutput":
        if self.total_marks > self.maximum_marks:
            raise ValueError(
                f"total_marks ({self.total_marks}) cannot exceed maximum_marks ({self.maximum_marks})."
            )
        return self


class TeacherReviewRequest(BaseModel):
    final_total_marks: float = Field(ge=0)
    final_feedback: str = Field(min_length=1, max_length=5000)
    evaluation_status: Literal["approved", "rejected"]
    teacher_comments: Optional[str] = Field(default=None, max_length=3000)
