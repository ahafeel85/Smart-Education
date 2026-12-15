"""Google Gemini API service with structured JSON parsing and controlled retries."""

import json
import logging
import re
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.exceptions import ExternalServiceError

logger = logging.getLogger("edumind.gemini")

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


def _extract_json_block(text: str) -> Dict[str, Any]:
    """Safely parse raw JSON or extract fenced JSON block."""
    cleaned = text.strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        return json.loads(fence_match.group(1))

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(cleaned[start : end + 1])

    raise json.JSONDecodeError("No valid JSON object found in Gemini output", cleaned, 0)


class GeminiService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _ensure_configured(self) -> None:
        if not self.settings.is_gemini_configured:
            raise ExternalServiceError(
                "Google Gemini API is not configured. Set GEMINI_API_KEY in backend/.env.",
                status_code=503,
            )

    def _call_api(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        history: Optional[List[Dict[str, str]]] = None,
        expect_json: bool = False,
        temperature: float = 0.3,
    ) -> str:
        self._ensure_configured()
        url = f"{GEMINI_API_BASE}/{self.settings.gemini_model}:generateContent"

        contents: List[Dict[str, Any]] = []
        for item in history or []:
            role = "model" if item.get("role") == "assistant" else "user"
            contents.append({"role": role, "parts": [{"text": item.get("content", "")}]})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        generation_config: Dict[str, Any] = {"temperature": temperature}
        if expect_json:
            generation_config["responseMimeType"] = "application/json"

        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": generation_config,
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        try:
            resp = httpx.post(
                url,
                params={"key": self.settings.gemini_api_key},
                json=payload,
                timeout=45.0,
            )
        except httpx.HTTPError as exc:
            logger.error("Gemini HTTP request failed: %s", exc)
            raise ExternalServiceError("Failed to contact Google Gemini API.") from exc

        if resp.status_code >= 400:
            logger.error("Gemini API error (%s): %s", resp.status_code, resp.text)
            if resp.status_code == 404:
                raise ExternalServiceError(
                    f"Gemini model '{self.settings.gemini_model}' was not found or is no longer available. "
                    "Set GEMINI_MODEL to an available model in backend/.env and restart the API.",
                    status_code=502,
                )
            raise ExternalServiceError(
                f"Gemini API returned error status {resp.status_code}."
            )

        body = resp.json()
        candidates = body.get("candidates") or []
        if not candidates:
            raise ExternalServiceError("Gemini returned no response candidates.")

        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join(part.get("text", "") for part in parts).strip()
        if not text:
            raise ExternalServiceError("Gemini returned an empty response.")
        return text

    def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        history: Optional[List[Dict[str, str]]] = None,
        temperature: float = 0.5,
    ) -> str:
        return self._call_api(
            prompt=prompt,
            system_instruction=system_instruction,
            history=history,
            expect_json=False,
            temperature=temperature,
        )

    def generate_json(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        max_retries: int = 2,
        temperature: float = 0.1,
    ) -> Dict[str, Any]:
        """Request structured JSON from Gemini with controlled retry on parse failure."""
        last_error: Optional[Exception] = None
        current_prompt = prompt
        for attempt in range(max_retries + 1):
            raw = self._call_api(
                prompt=current_prompt,
                system_instruction=system_instruction,
                expect_json=True,
                temperature=temperature,
            )
            try:
                return _extract_json_block(raw)
            except (json.JSONDecodeError, ValueError) as exc:
                last_error = exc
                logger.warning(
                    "Gemini returned invalid JSON on attempt %d: %s", attempt + 1, exc
                )
                current_prompt = (
                    f"{prompt}\n\nIMPORTANT: Return ONLY a single valid JSON object with no markdown or commentary."
                )

        raise ExternalServiceError(
            f"AI returned invalid JSON after {max_retries + 1} attempts: {last_error}",
            status_code=502,
        )


def get_gemini_service(
    settings: Settings = Depends(get_settings),
) -> GeminiService:
    return GeminiService(settings)
