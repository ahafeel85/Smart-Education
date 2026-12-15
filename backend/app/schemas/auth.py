"""Authentication and profile Pydantic schemas."""

from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    # Security: Never allow self-registration as admin
    role: Literal["student", "teacher"] = "student"
    grade: Optional[str] = Field(default=None, max_length=60)
    academic_level: Optional[str] = Field(default=None, max_length=60)
    turnstile_token: Optional[str] = Field(default=None, max_length=2048)


class ProfileResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: Literal["student", "teacher", "admin"]
    grade: Optional[str] = None
    academic_level: Optional[str] = None
    learning_streak: int = 0
