"""Domain model for user profiles."""

from dataclasses import dataclass
from typing import Optional


@dataclass
class ProfileModel:
    id: str
    email: str
    full_name: str
    role: str = "student"
    grade: Optional[str] = None
    academic_level: Optional[str] = None
    learning_streak: int = 0
