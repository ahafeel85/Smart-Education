"""Examination & Question Paper Generator Pydantic schemas."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, model_validator

QuestionType = Literal[
    "Multiple Choice",
    "Short Answer",
    "Long Answer",
    "Application-Based",
    "Higher-Order Thinking",
]


class QuestionPaperRequest(BaseModel):
    subject: str = Field(min_length=2, max_length=120)
    grade: str = Field(min_length=1, max_length=60)
    academic_level: Optional[str] = Field(default="Secondary", max_length=60)
    topics: List[str] = Field(min_length=1, max_length=20)
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = "Mixed"
    num_questions: int = Field(ge=1, le=50)
    question_types: List[QuestionType] = Field(min_length=1)
    total_marks: float = Field(gt=0, le=500)
    duration_minutes: int = Field(ge=10, le=360)


class GeneratedQuestion(BaseModel):
    number: int = Field(ge=1)
    question_text: str = Field(min_length=5)
    question_type: str
    topic: str
    difficulty: str
    marks: float = Field(gt=0)
    options: Optional[List[str]] = None
    answer: str = Field(min_length=1)
    marking_scheme: str = Field(min_length=3)


class GeneratedSection(BaseModel):
    section_code: str
    title: str
    section_marks: float = Field(gt=0)
    questions: List[GeneratedQuestion] = Field(min_length=1)


class GeneratedPaperOutput(BaseModel):
    title: str
    subject: str
    grade: str
    duration_minutes: int
    total_marks: float
    sections: List[GeneratedSection] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_marks_sum(self) -> "GeneratedPaperOutput":
        computed = round(
            sum(q.marks for sec in self.sections for q in sec.questions), 2
        )
        if abs(computed - round(self.total_marks, 2)) > 0.01:
            raise ValueError(
                f"Sum of question marks ({computed}) does not equal total_marks ({self.total_marks})."
            )
        return self
