"""File validation helpers for uploaded answer sheets and study materials."""

from pathlib import Path
from typing import Tuple

from fastapi import UploadFile, status

from app.core.exceptions import EduMindException

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_PDF_MIMES = {"application/pdf"}
ALLOWED_MIMES = ALLOWED_IMAGE_MIMES | ALLOWED_PDF_MIMES
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}

# Magic byte signatures for content validation
MAGIC_SIGNATURES = {
    "pdf": b"%PDF-",
    "png": b"\x89PNG\r\n\x1a\n",
    "jpeg": b"\xff\xd8\xff",
    "webp": b"RIFF",
}


def detect_file_kind(content: bytes) -> str | None:
    if content.startswith(MAGIC_SIGNATURES["pdf"]):
        return "pdf"
    if content.startswith(MAGIC_SIGNATURES["png"]):
        return "png"
    if content.startswith(MAGIC_SIGNATURES["jpeg"]):
        return "jpeg"
    if content.startswith(MAGIC_SIGNATURES["webp"]) and len(content) >= 12 and content[8:12] == b"WEBP":
        return "webp"
    return None


async def validate_upload_file(
    upload: UploadFile,
    max_bytes: int,
) -> Tuple[bytes, str, str]:
    """Validate extension, MIME type, size, and magic bytes.

    Returns (raw_bytes, safe_filename, detected_kind).
    """
    filename = Path(upload.filename or "upload").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise EduMindException(
            detail=f"Unsupported file extension '{ext}'. Allowed: JPG, PNG, WEBP, PDF.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_FILE_EXTENSION",
        )

    content_type = (upload.content_type or "").lower()
    if content_type and content_type not in ALLOWED_MIMES:
        raise EduMindException(
            detail=f"Unsupported MIME type '{content_type}'. Allowed: JPG, PNG, WEBP, PDF.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_MIME_TYPE",
        )

    raw = await upload.read()
    if not raw:
        raise EduMindException(
            detail="Uploaded file is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="EMPTY_FILE",
        )

    if len(raw) > max_bytes:
        limit_mb = round(max_bytes / (1024 * 1024), 1)
        raise EduMindException(
            detail=f"File exceeds maximum allowed size of {limit_mb} MB.",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            error_code="FILE_TOO_LARGE",
        )

    detected = detect_file_kind(raw)
    if not detected:
        raise EduMindException(
            detail="File content does not match a valid PDF, PNG, JPEG, or WEBP signature.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="INVALID_FILE_CONTENT",
        )

    if ext == ".pdf" and detected != "pdf":
        raise EduMindException(
            detail="File extension is .pdf but content is not a valid PDF document.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="MIME_CONTENT_MISMATCH",
        )

    if ext in {".jpg", ".jpeg", ".png", ".webp"} and detected == "pdf":
        raise EduMindException(
            detail="File extension is an image format but content is a PDF.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_code="MIME_CONTENT_MISMATCH",
        )

    return raw, filename, detected
