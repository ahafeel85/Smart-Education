"""Domain models for AI Personal Tutor chat sessions and messages."""

from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class ChatMessageModel:
    id: str
    session_id: str
    user_id: str
    role: str
    content: str
    mode: Optional[str] = None
    created_at: str = ""


@dataclass
class ChatSessionModel:
    id: str
    user_id: str
    title: str
    subject: Optional[str] = None
    mode: str = "detailed_explanation"
    messages: List[ChatMessageModel] = field(default_factory=list)
