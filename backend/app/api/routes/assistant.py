"""Conversational RAG Legal Assistant endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from ai_engine.voice.tts import TTSUnavailable, synthesize_speech
from app.api.deps import client_ip, get_current_user, get_db, get_optional_user
from app.core.config import get_settings
from app.models.orm import Conversation, ConversationMessage, User
from app.models.schemas import (
    AssistantAskRequest,
    AssistantAskResponse,
    ConversationDetailOut,
    ConversationMessageOut,
    ConversationOut,
    TTSRequest,
)
from app.services.answers import ask_legal_assistant
from app.services.index_meta import EmbeddingMismatch
from app.services.search import SearchError
from app.services.subscriptions import check_and_consume_feature

router = APIRouter()


@router.post("/ask", response_model=AssistantAskResponse)
def ask(
    body: AssistantAskRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> AssistantAskResponse:
    ctx = check_and_consume_feature(
        db,
        user,
        "ai_question",
        client_key=client_ip(request),
        metadata={"endpoint": "assistant/ask"},
    )
    try:
        res = ask_legal_assistant(
            db,
            body,
            user=user,
            organization_id=ctx.organization.id if ctx.organization else None,
        )
        db.commit()
        return res
    except EmbeddingMismatch as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except SearchError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/tts")
def text_to_speech(
    body: TTSRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> Response:
    """Synthesize spoken Amharic or English audio when a server TTS engine is configured."""
    check_and_consume_feature(
        db,
        user,
        "voice_search",
        client_key=client_ip(request),
        record=False,
    )
    settings = get_settings()
    try:
        res = synthesize_speech(
            body.text,
            language=body.language or "en",
            openai_api_key=settings.openai_api_key,
        )
    except TTSUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(
        content=res.audio_bytes,
        media_type=res.content_type,
        headers={"X-TTS-Backend": res.backend},
    )


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ConversationOut]:
    counts = dict(
        db.query(ConversationMessage.conversation_id, func.count(ConversationMessage.id))
        .join(Conversation, Conversation.id == ConversationMessage.conversation_id)
        .filter(Conversation.user_id == user.id)
        .group_by(ConversationMessage.conversation_id)
        .all()
    )
    rows = (
        db.query(Conversation)
        .filter(Conversation.user_id == user.id)
        .order_by(Conversation.updated_at.desc())
        .limit(50)
        .all()
    )
    return [
        ConversationOut(
            id=c.id,
            title=c.title,
            language=c.language,
            created_at=c.created_at,
            updated_at=c.updated_at,
            message_count=int(counts.get(c.id, 0)),
        )
        for c in rows
    ]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationDetailOut:
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == user.id)
        .one_or_none()
    )
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ConversationDetailOut(
        id=conv.id,
        title=conv.title,
        language=conv.language,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
        message_count=len(conv.messages),
        messages=[ConversationMessageOut.model_validate(m) for m in conv.messages],
    )


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(
    conversation_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == user.id)
        .one_or_none()
    )
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return Response(status_code=204)
