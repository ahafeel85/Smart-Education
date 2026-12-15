"""PDF text extraction using PyMuPDF with scanned-PDF detection."""

from dataclasses import dataclass
from typing import List

import fitz  # PyMuPDF


@dataclass
class PdfExtractionResult:
    text: str
    page_count: int
    is_scanned: bool
    rendered_pages_png: List[bytes]


def extract_pdf_text(raw_bytes: bytes, max_pages: int = 15) -> PdfExtractionResult:
    """Extract embedded text from PDF; if scanned/empty, render pages to PNG for OCR."""
    text_parts: List[str] = []
    rendered_pages: List[bytes] = []

    with fitz.open(stream=raw_bytes, filetype="pdf") as doc:
        page_count = len(doc)
        pages_to_read = min(page_count, max_pages)
        for idx in range(pages_to_read):
            page = doc[idx]
            page_text = page.get_text("text").strip()
            if page_text:
                text_parts.append(page_text)

        combined_text = "\n\n".join(text_parts).strip()
        is_scanned = len(combined_text) < 20

        if is_scanned:
            for idx in range(pages_to_read):
                pix = doc[idx].get_pixmap(dpi=200)
                rendered_pages.append(pix.tobytes("png"))

    return PdfExtractionResult(
        text=combined_text,
        page_count=page_count,
        is_scanned=is_scanned,
        rendered_pages_png=rendered_pages,
    )
