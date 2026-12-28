"""Hybrid search, voice transcription preview, voice search, and suggestions endpoints."""

import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import client_ip, get_db, get_optional_user
from app.core.config import get_settings
from app.models.orm import SearchHistory, User
from app.models.schemas import (
    AnswerResponse,
    SearchFilters,
    SearchRequest,
    SearchResponse,
    SearchSuggestionOut,
    VoiceTranscribeResponse,
)
from app.services.answers import grounded_answer
from app.services.asr import ASRUnavailable, transcribe_detailed
from app.services.index_meta import EmbeddingMismatch
from app.services.search import SearchError, get_search_suggestions, search_documents
from app.services.subscriptions import check_and_consume_feature

router = APIRouter()

ALLOWED_AUDIO_EXTS = {".wav", ".webm", ".mp3", ".m4a", ".mp4", ".ogg", ".mpeg"}


@router.get("/suggestions", response_model=list[SearchSuggestionOut])
def suggestions(
    q: str = Query(min_length=2, max_length=200),
    limit: int = Query(default=8, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[SearchSuggestionOut]:
    return get_search_suggestions(db, q, limit=limit)


@router.post("", response_model=SearchResponse)
def search(
    body: SearchRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> SearchResponse:
    if body.collection_scope in ("private", "all") or body.search_mode == "custom_ai":
        feature = "custom_ai_search"
    elif body.search_mode in ("advanced", "semantic", "cross_lingual"):
        feature = "advanced_search"
    else:
        feature = "basic_search"

    ctx = check_and_consume_feature(
        db,
        user,
        feature,
        client_key=client_ip(request),
        metadata={"mode": body.search_mode, "scope": body.collection_scope},
    )
    res = _run_search(
        db,
        body.query,
        body,
        transcript=None,
        organization_id=ctx.organization.id if ctx.organization else None,
    )
    _log_history(db, user, body.query, "text", res, body)
    db.commit()
    return res


@router.post("/answer", response_model=AnswerResponse)
def answer(
    body: SearchRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> AnswerResponse:
    ctx = check_and_consume_feature(
        db,
        user,
        "ai_question",
        client_key=client_ip(request),
        metadata={"endpoint": "search/answer"},
    )
    found = _run_search(
        db,
        body.query,
        body,
        transcript=None,
        organization_id=ctx.organization.id if ctx.organization else None,
    )
    text, model = grounded_answer(body.query, found.results)
    _log_history(db, user, body.query, "text", found, body)
    db.commit()
    return AnswerResponse(
        query=found.query,
        answer=text,
        low_confidence=found.low_confidence,
        used_model=model,
        results=found.results,
    )


@router.post("/transcribe", response_model=VoiceTranscribeResponse)
async def transcribe_only(
    request: Request,
    file: UploadFile = File(...),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> VoiceTranscribeResponse:
    """Transcribe uploaded audio via Whisper so users can review/edit before submitting search."""
    check_and_consume_feature(
        db,
        user,
        "voice_search",
        client_key=client_ip(request),
        record=False,
    )
    temp_path = await _save_temp_audio(file)
    try:
        result = transcribe_detailed(temp_path)
    except ASRUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    finally:
        temp_path.unlink(missing_ok=True)
    return VoiceTranscribeResponse(
        transcript=result.transcript,
        detected_language=result.detected_language,
        backend=result.backend,
        disclaimer=(
            "Review the transcription before searching. Amharic speech recognition accuracy "
            "depends on audio clarity and the configured Whisper model."
        ),
    )


@router.post("/voice", response_model=SearchResponse)
async def search_voice(
    request: Request,
    file: UploadFile = File(...),
    document_type: str | None = Form(None),
    category: str | None = Form(None),
    language: str | None = Form(None),
    year_from: int | None = Form(None),
    year_to: int | None = Form(None),
    institution: str | None = Form(None),
    volume: str | None = Form(None),
    limit: int = Form(10),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> SearchResponse:
    ctx = check_and_consume_feature(
        db,
        user,
        "voice_search",
        client_key=client_ip(request),
        metadata={"endpoint": "search/voice"},
    )
    temp_path = await _save_temp_audio(file)
    try:
        result = transcribe_detailed(temp_path)
    except ASRUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    finally:
        temp_path.unlink(missing_ok=True)

    filters = SearchFilters(
        document_type=document_type or None,
        category=category or None,
        language=language or None,
        year_from=year_from,
        year_to=year_to,
        institution=institution or None,
        volume=volume or None,
        search_mode="advanced",
        limit=min(max(limit, 1), 50),
    )
    res = _run_search(
        db,
        result.transcript,
        filters,
        transcript=result.transcript,
        organization_id=ctx.organization.id if ctx.organization else None,
    )
    _log_history(db, user, result.transcript, "voice", res, filters)
    db.commit()
    return res


async def _save_temp_audio(file: UploadFile) -> Path:
    settings = get_settings()
    payload = await file.read()
    if not payload:
        raise HTTPException(status_code=422, detail="The audio recording is empty.")
    if len(payload) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="The recording exceeds the upload size limit.")
    suffix = Path(file.filename or "query.wav").suffix.lower() or ".wav"
    if suffix not in ALLOWED_AUDIO_EXTS:
        suffix = ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as handle:
        handle.write(payload)
        return Path(handle.name)


def _run_search(
    db: Session,
    query: str,
    filters: SearchFilters,
    transcript: str | None,
    *,
    organization_id=None,
) -> SearchResponse:
    try:
        return search_documents(db, query, filters, transcript=transcript, organization_id=organization_id)
    except EmbeddingMismatch as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except SearchError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


def _log_history(
    db: Session,
    user: User | None,
    query: str,
    search_type: str,
    res: SearchResponse,
    filters: SearchFilters,
) -> None:
    if user is None:
        return
    try:
        db.add(
            SearchHistory(
                user_id=user.id,
                query=query[:1000],
                search_type=search_type,
                detected_language=res.language,
                filters_json=filters.model_dump(exclude_none=True),
                results_count=len(res.results),
                took_ms=res.took_ms,
            )
        )
        db.commit()
    except Exception:
        db.rollback()
