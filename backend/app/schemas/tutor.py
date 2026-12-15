"""AI Personal Tutor Pydantic schemas."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

TutorMode = Literal[
    "explain_like_10",
    "detailed_explanation",
    "generate_notes",
    "generate_quiz",
    "summarize_chapter",
    "generate_flashcards",
    "practice_questions",
]


class TutorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    session_id: Optional[str] = None
    subject: Optional[str] = Field(default="General", max_length=120)
    mode: TutorMode = "detailed_explanation"
    academic_level: Optional[str] = Field(default="Secondary", max_length=60)
    study_material_context: Optional[str] = Field(default=None, max_length=15000)


class ChatMessageOut(BaseModel):
    id: str
    session_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    mode: Optional[str] = None
    created_at: str


class ChatSessionOut(BaseModel):
    id: str
    title: str
    subject: Optional[str] = None
    mode: str
    created_at: str
    updated_at: str
    messages: Optional[List[ChatMessageOut]] = None
