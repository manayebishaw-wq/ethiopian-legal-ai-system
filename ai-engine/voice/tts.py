"""Text-to-Speech (TTS) audio generation supporting Amharic and English with honest backend resolution."""

from __future__ import annotations

import logging
import tempfile
from dataclasses import dataclass
from pathlib import Path

import httpx

logger = logging.getLogger(__name__)


class TTSUnavailable(RuntimeError):
    pass


@dataclass
class TTSResult:
    audio_bytes: bytes
    content_type: str
    backend: str
    language: str


def synthesize_speech(
    text: str,
    *,
    language: str = "en",
    openai_api_key: str = "",
    tts_model: str = "gpt-4o-mini-tts",
) -> TTSResult:
    """Synthesize speech audio bytes when an external or host TTS engine is configured."""
    clean = " ".join((text or "").split()).strip()[:2000]
    if not clean:
        raise ValueError("Provide text to synthesize into speech.")

    if openai_api_key:
        try:
            resp = httpx.post(
                "https://api.openai.com/v1/audio/speech",
                headers={"Authorization": f"Bearer {openai_api_key}"},
                json={
                    "model": tts_model,
                    "voice": "alloy",
                    "input": clean,
                    "response_format": "mp3",
                },
                timeout=45,
            )
            resp.raise_for_status()
            return TTSResult(
                audio_bytes=resp.content,
                content_type="audio/mpeg",
                backend="openai-tts",
                language=language,
            )
        except Exception as exc:
            logger.warning("OpenAI TTS failed (%s); checking offline pyttsx3 fallback", exc)

    try:
        import pyttsx3

        engine = pyttsx3.init()
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            tmp_path = Path(tmp.name)
        try:
            engine.save_to_file(clean, str(tmp_path))
            engine.runAndWait()
            data = tmp_path.read_bytes()
            if data:
                return TTSResult(
                    audio_bytes=data,
                    content_type="audio/wav",
                    backend="pyttsx3-local",
                    language=language,
                )
        finally:
            tmp_path.unlink(missing_ok=True)
    except Exception as exc:
        logger.debug("Local pyttsx3 TTS unavailable: %s", exc)

    raise TTSUnavailable(
        "Server TTS audio generation requires OPENAI_API_KEY or pyttsx3; "
        "use device/browser speech synthesis or configure a TTS backend."
    )
