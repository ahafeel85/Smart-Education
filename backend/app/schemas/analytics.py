"""Weakness Detector & Analytics Pydantic schemas."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class RecommendationItem(BaseModel):
    topic: str
    priority: Literal["high", "medium", "low"]
    reason: str
    suggested_practice: str
    estimated_minutes: int = Field(gt=0)


class SubjectAnalyticsItem(BaseModel):
    subject: str
    average_percentage: float
    attempts: int
    status: Literal["strong", "developing", "weak"]


class TopicAnalyticsItem(BaseModel):
    subject: str
    topic: str
    average_percentage: float
    attempts: int
    status: Literal["strong", "developing", "weak"]


class StudentAnalyticsResponse(BaseModel):
    student_id: str
    total_evaluations: int
    has_sufficient_data: bool
    minimum_data_threshold: int
    average_percentage: float
    trend_delta: float
    weak_subjects: List[str]
    strong_subjects: List[str]
    weak_topics: List[str]
    strong_topics: List[str]
    repeated_mistakes: List[str]
    subject_averages: List[SubjectAnalyticsItem]
    topic_averages: List[TopicAnalyticsItem]
    summary_insight: str
    recommendations: List[RecommendationItem]
    exam_history: List[dict]
    notice: Optional[str] = None
