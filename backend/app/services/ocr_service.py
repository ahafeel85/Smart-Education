"""Document OCR & PDF text extraction service (PyMuPDF + Pillow + Tesseract)."""

import logging
import shutil
from dataclasses import dataclass
from typing import Optional

import pytesseract
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import ExternalServiceError
from app.utils.image_processor import preprocess_image_for_ocr
from app.utils.pdf_extractor import extract_pdf_text

logger = logging.getLogger("edumind.ocr")


@dataclass
class DocumentExtractionResult:
    extracted_text: str
    source_kind: str
    page_count: int
    ocr_used: bool
    ocr_confidence: Optional[float]
    warning: Optional[str]


class OCRService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        if settings.tesseract_cmd:
            pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd

    def _check_tesseract_available(self) -> bool:
        if self.settings.tesseract_cmd:
            return True
        return shutil.which("tesseract") is not None

    def _ocr_image_bytes(self, raw_bytes: bytes) -> tuple[str, Optional[float], Optional[str]]:
        if not self._check_tesseract_available():
            raise ExternalServiceError(
                "Tesseract OCR binary is not installed or not in PATH. Install Tesseract OCR or set TESSERACT_CMD in backend/.env.",
                status_code=503,
            )

        processed, _size = preprocess_image_for_ocr(raw_bytes)
        try:
            data = pytesseract.image_to_data(
                processed, output_type=pytesseract.Output.DICT
            )
        except Exception as exc:
            logger.error("Tesseract OCR execution failed: %s", exc)
            raise ExternalServiceError(f"OCR processing failed: {exc}") from exc

        words = []
        confidences = []
        for text, conf in zip(data.get("text", []), data.get("conf", [])):
            cleaned = (text or "").strip()
            if cleaned:
                words.append(cleaned)
            try:
                c_val = float(conf)
                if c_val >= 0:
                    confidences.append(c_val)
            except (TypeError, ValueError):
                pass

        extracted = " ".join(words).strip()
        avg_conf = round(sum(confidences) / len(confidences), 2) if confidences else 0.0

        warning = None
        if not extracted:
            warning = "No legible text could be extracted from the uploaded image. Teacher review is required."
        elif avg_conf < 65.0:
            warning = (
                f"Handwriting / OCR confidence is low ({avg_conf}%). "
                "Please verify the extracted text before finalizing marks."
            )

        return extracted, avg_conf, warning

    def process_document(self, raw_bytes: bytes, detected_kind: str) -> DocumentExtractionResult:
        """Process a validated PDF or image file into text with OCR confidence metadata."""
        if detected_kind == "pdf":
            pdf_result = extract_pdf_text(raw_bytes)
            if not pdf_result.is_scanned:
                return DocumentExtractionResult(
                    extracted_text=pdf_result.text,
                    source_kind="pdf",
                    page_count=pdf_result.page_count,
                    ocr_used=False,
                    ocr_confidence=100.0,
                    warning=None,
                )

            # Scanned PDF — run OCR on rendered pages
            page_texts = []
            confs = []
            warnings = []
            for page_png in pdf_result.rendered_pages_png:
                text, conf, warn = self._ocr_image_bytes(page_png)
                if text:
                    page_texts.append(text)
                if conf is not None:
                    confs.append(conf)
                if warn:
                    warnings.append(warn)

            avg_conf = round(sum(confs) / len(confs), 2) if confs else 0.0
            return DocumentExtractionResult(
                extracted_text="\n\n".join(page_texts).strip(),
                source_kind="pdf_scanned",
                page_count=pdf_result.page_count,
                ocr_used=True,
                ocr_confidence=avg_conf,
                warning=warnings[0] if warnings else None,
            )

        # Image path (PNG / JPEG / WEBP)
        text, conf, warning = self._ocr_image_bytes(raw_bytes)
        return DocumentExtractionResult(
            extracted_text=text,
            source_kind=detected_kind,
            page_count=1,
            ocr_used=True,
            ocr_confidence=conf,
            warning=warning,
        )


def get_ocr_service(settings: Settings = Depends(get_settings)) -> OCRService:
    return OCRService(settings)
