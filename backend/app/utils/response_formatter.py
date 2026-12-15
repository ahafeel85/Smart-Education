"""Standard API response formatting and grade computation helpers."""

from typing import Any, Dict


def success_response(data: Any, message: str = "OK") -> Dict[str, Any]:
    return {
        "success": True,
        "message": message,
        "data": data,
    }


def compute_grade(percentage: float) -> str:
    if percentage >= 90:
        return "Outstanding"
    if percentage >= 80:
        return "Excellent"
    if percentage >= 70:
        return "Very Good"
    if percentage >= 60:
        return "Good"
    if percentage >= 50:
        return "Satisfactory"
    return "Needs Improvement"
