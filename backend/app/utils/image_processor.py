"""Image preprocessing with Pillow to improve OCR readability."""

import io
from typing import Tuple

from PIL import Image, ImageEnhance, ImageOps


def preprocess_image_for_ocr(raw_bytes: bytes) -> Tuple[Image.Image, Tuple[int, int]]:
    """Open, auto-orient, convert to grayscale, and enhance contrast for OCR."""
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img.load()
        oriented = ImageOps.exif_transpose(img)
        original_size = oriented.size
        gray = ImageOps.grayscale(oriented)
        # Upscale small images slightly for better Tesseract accuracy
        width, height = gray.size
        if width < 1000:
            scale = min(2.0, 1000 / max(width, 1))
            gray = gray.resize(
                (int(width * scale), int(height * scale)),
                Image.Resampling.LANCZOS,
            )
        enhanced = ImageEnhance.Contrast(gray).enhance(1.6)
        sharpened = ImageEnhance.Sharpness(enhanced).enhance(1.4)
        return sharpened.copy(), original_size
