"""Voice transcription with Whisper and automatic Amharic/English language detection."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import httpx

from ai_engine.ingestion.pdf_processor import detect_script_language

logger = logging.getLogger(__name__)
_whisper_model = None
_hf_pipeline = None


class ASRUnavailable(RuntimeError):
    pass


@dataclass
class TranscriptionResult:
    transcript: str
    detected_language: str
    backend: str


def transcribe_audio_file(
    path: Path,
    *,
    asr_backend: str = "auto",
    openai_api_key: str = "",
    openai_whisper_model: str = "whisper-1",
    whisper_model_name: str = "base",
    hf_asr_model: str = "openai/whisper-small",
) -> TranscriptionResult:
    """Transcribe an audio query file using the configured ASR backend."""
    choice = (asr_backend or "auto").strip().lower()
    if choice in {"none", "disabled"}:
        raise ASRUnavailable("Voice recognition is disabled (ASR_BACKEND=none). Enable whisper or OpenAI.")

    if choice == "auto":
        order = ["openai", "whisper", "huggingface"] if openai_api_key else ["whisper", "huggingface"]
    else:
        order = [choice]

    errors: list[str] = []
    for backend in order:
        try:
            text, detected = _dispatch(
                backend,
                path,
                openai_api_key=openai_api_key,
                openai_whisper_model=openai_whisper_model,
                whisper_model_name=whisper_model_name,
                hf_asr_model=hf_asr_model,
            )
            cleaned = text.strip()
            if cleaned:
                lang = detected or detect_script_language(cleaned)
                return TranscriptionResult(transcript=cleaned, detected_language=lang, backend=backend)
            errors.append(f"{backend}: empty transcription")
        except ASRUnavailable as exc:
            errors.append(str(exc))
        except Exception as exc:
            logger.warning("ASR backend %s failed: %s", backend, exc, exc_info=True)
            errors.append(f"{backend}: {exc}")

    raise ASRUnavailable(
        "Voice transcription unavailable. Configure OPENAI_API_KEY or local Whisper model. "
        + " ".join(errors)
    )


def _dispatch(
    backend: str,
    path: Path,
    *,
    openai_api_key: str,
    openai_whisper_model: str,
    whisper_model_name: str,
    hf_asr_model: str,
) -> tuple[str, str | None]:
    if backend == "openai":
        if not openai_api_key:
            raise ASRUnavailable("OpenAI transcription requires OPENAI_API_KEY.")
        with path.open("rb") as handle:
            resp = httpx.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {openai_api_key}"},
                data={"model": openai_whisper_model},
                files={"file": (path.name, handle, "application/octet-stream")},
                timeout=120,
            )
        resp.raise_for_status()
        payload = resp.json()
        return payload.get("text") or "", payload.get("language")

    if backend == "whisper":
        global _whisper_model
        try:
            import whisper
        except ImportError as exc:
            raise ASRUnavailable("openai-whisper is not installed.") from exc
        if _whisper_model is None:
            logger.info("Loading Whisper model '%s'", whisper_model_name)
            _whisper_model = whisper.load_model(whisper_model_name)
        result = _whisper_model.transcribe(str(path), fp16=False)
        return result.get("text") or "", result.get("language")

    if backend == "huggingface":
        global _hf_pipeline
        try:
            from transformers import pipeline
        except ImportError as exc:
            raise ASRUnavailable("transformers is not installed.") from exc
        if _hf_pipeline is None:
            logger.info("Loading HuggingFace ASR model '%s'", hf_asr_model)
            _hf_pipeline = pipeline("automatic-speech-recognition", model=hf_asr_model)
        res = _hf_pipeline(str(path))
        if isinstance(res, dict):
            return res.get("text") or "", None
        return str(res or ""), None

    raise ASRUnavailable(f"Unknown ASR backend '{backend}'.")
