"""Speech-to-text transcription wrapper delegating to ai-engine/voice."""

from pathlib import Path

from ai_engine.voice.speech import ASRUnavailable, TranscriptionResult, transcribe_audio_file
from app.core.config import get_settings


def transcribe_detailed(path: Path) -> TranscriptionResult:
    settings = get_settings()
    return transcribe_audio_file(
        path,
        asr_backend=settings.asr_backend,
        openai_api_key=settings.openai_api_key,
        openai_whisper_model=settings.openai_whisper_model,
        whisper_model_name=settings.whisper_model,
        hf_asr_model=settings.hf_asr_model,
    )


def transcribe(path: Path) -> str:
    return transcribe_detailed(path).transcript


__all__ = ["ASRUnavailable", "TranscriptionResult", "transcribe", "transcribe_detailed"]
