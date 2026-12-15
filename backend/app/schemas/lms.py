"""Pydantic schemas for the EduMind AI+ Learning Management System (LMS)."""

from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

DifficultyLevel = Literal["Beginner", "Intermediate", "Advanced"]
LessonType = Literal["text", "video", "pdf", "interactive", "quiz"]
QuizQuestionType = Literal["mcq", "true_false", "fill_blank", "short_answer", "programming"]
ApprovalStatus = Literal["pending", "approved", "rejected", "archived"]


class LessonProgressRequest(BaseModel):
    course_id: str
    is_completed: bool = True
    time_spent_seconds: int = Field(default=60, ge=0, le=36000)


class LessonNoteRequest(BaseModel):
    course_id: str
    content: str = Field(min_length=1, max_length=10000)


class BookmarkRequest(BaseModel):
    lesson_id: Optional[str] = None


class CourseReviewRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=2000)


class QuizSubmitRequest(BaseModel):
    answers: Dict[str, str] = Field(default_factory=dict)


class TeacherCourseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=10, max_length=3000)
    category_id: Optional[str] = None
    difficulty: DifficultyLevel = "Beginner"
    duration_hours: float = Field(default=8.0, ge=0.5, le=200.0)
    thumbnail_url: Optional[str] = None
    learning_objectives: List[str] = Field(default_factory=list)
    prerequisites: List[str] = Field(default_factory=list)
    skills_gained: List[str] = Field(default_factory=list)
    is_published: bool = False


class TeacherCourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=180)
    description: Optional[str] = Field(default=None, min_length=10, max_length=3000)
    category_id: Optional[str] = None
    difficulty: Optional[DifficultyLevel] = None
    duration_hours: Optional[float] = Field(default=None, ge=0.5, le=200.0)
    is_published: Optional[bool] = None
    learning_objectives: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    skills_gained: Optional[List[str]] = None


class TeacherModuleCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    description: Optional[str] = Field(default=None, max_length=1000)
    sort_order: int = Field(default=1, ge=1)


class TeacherLessonCreate(BaseModel):
    course_id: str
    title: str = Field(min_length=2, max_length=180)
    lesson_type: LessonType = "text"
    content_markdown: str = Field(min_length=10, max_length=30000)
    code_example: Optional[str] = None
    exercise_prompt: Optional[str] = None
    video_url: Optional[str] = None
    pdf_url: Optional[str] = None
    duration_minutes: int = Field(default=15, ge=1, le=240)
    sort_order: int = Field(default=1, ge=1)
    is_preview: bool = False


class TeacherQuizQuestionCreate(BaseModel):
    question_type: QuizQuestionType = "mcq"
    prompt: str = Field(min_length=5, max_length=2000)
    options: List[str] = Field(default_factory=list)
    correct_answer: str = Field(min_length=1, max_length=1000)
    explanation: str = Field(default="", max_length=2000)
    points: int = Field(default=2, ge=1, le=50)


class TeacherQuizCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    module_id: Optional[str] = None
    lesson_id: Optional[str] = None
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
    time_limit_minutes: Optional[int] = Field(default=15, ge=1, le=180)
    passing_percentage: float = Field(default=70.0, ge=0.0, le=100.0)
    is_final_assessment: bool = False
    questions: List[TeacherQuizQuestionCreate] = Field(min_length=1)


class AdminCourseModeration(BaseModel):
    approval_status: Optional[ApprovalStatus] = None
    is_featured: Optional[bool] = None
    is_published: Optional[bool] = None
