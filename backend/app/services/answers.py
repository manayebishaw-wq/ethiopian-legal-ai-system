"""Grounded RAG legal assistant service backed by ai-engine/rag and persisted conversation history."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.orm import Session

from ai_engine.rag.assistant import GroundedPassage, RAGAnswer, generate_grounded_rag_answer
from app.core.config import get_settings
from app.core.legal_catalogue import suggest_catalogue_entries
from app.models.orm import Conversation, ConversationMessage, LegalDocument, User
from app.models.schemas import (
    AssistantAskRequest,
    AssistantAskResponse,
    CitationOut,
    SearchFilters,
    SearchHit,
)
from app.services.metadata import detect_language
from app.services.search import search_documents
from app.services.serializers import serialize_document


def grounded_answer(query: str, hits: list[SearchHit]) -> tuple[str, str]:
    """Legacy concise brief generator used by /api/v1/search/answer."""
    settings = get_settings()
    passages = [_hit_to_passage(hit) for hit in hits]
    rag = generate_grounded_rag_answer(
        question=query,
        language=detect_language(query),
        passages=passages,
        openai_api_key=settings.openai_api_key,
        openai_chat_model=settings.openai_chat_model,
        answer_with_openai=settings.answer_with_openai,
        low_confidence=not bool(hits),
    )
    return f"{rag.answer}\n\n{rag.disclaimer}", rag.used_model


def ask_legal_assistant(
    db: Session,
    body: AssistantAskRequest,
    *,
    user: User | None = None,
    organization_id: UUID | None = None,
) -> AssistantAskResponse:
    """Execute full RAG pipeline with grounded retrieval, citation tracking, and conversation memory."""
    settings = get_settings()
    question = " ".join(body.question.split())
    detected_lang = body.language or detect_language(question)
    filters = body.filters or SearchFilters(limit=8)
    filters.limit = min(max(filters.limit, 6), 12)

    conversation: Conversation | None = None
    history_turns: list[dict[str, str]] = []
    if user is not None:
        if body.conversation_id:
            conversation = (
                db.query(Conversation)
                .filter(Conversation.id == body.conversation_id, Conversation.user_id == user.id)
                .one_or_none()
            )
        if conversation is None:
            conversation = Conversation(
                user_id=user.id,
                title=question[:120],
                language=detected_lang,
            )
            db.add(conversation)
            db.flush()
        else:
            history_turns = [
                {"role": m.role, "content": m.content}
                for m in conversation.messages[-6:]
            ]

    # Expand follow-up query with recent user turn context if question is brief
    retrieval_query = question
    if history_turns and len(question.split()) < 6:
        last_user = next((t["content"] for t in reversed(history_turns) if t["role"] == "user"), "")
        if last_user:
            retrieval_query = f"{last_user} {question}"[:1500]

    if filters.search_mode == "basic":
        filters.search_mode = "advanced" if organization_id is None else "custom_ai"
    if organization_id is not None and filters.collection_scope == "public":
        filters.collection_scope = "all"

    search_res = search_documents(db, retrieval_query, filters, organization_id=organization_id)
    passages = [_hit_to_passage(hit) for hit in search_res.results]

    rag: RAGAnswer = generate_grounded_rag_answer(
        question=question,
        language=detected_lang,
        passages=passages,
        history_turns=history_turns,
        openai_api_key=settings.openai_api_key,
        openai_chat_model=settings.openai_chat_model,
        answer_with_openai=settings.answer_with_openai,
        low_confidence=search_res.low_confidence or not search_res.results,
    )
    if rag.insufficient_evidence:
        suggestions = suggest_catalogue_entries(question, limit=3)
        if suggestions:
            refs_note = "; ".join(
                f"{item['title_en']} ({item['proclamation_number'] or item['volume_number']})"
                for item in suggestions
            )
            rag.missing_evidence = (rag.missing_evidence or "") + (
                f" Suggested Ethiopian legal references matching your query (awaiting full PDF upload in Admin): {refs_note}."
            )

    citations = [
        CitationOut(
            document_id=hit.document_id,
            title=hit.title,
            document_type=hit.document_type,
            proclamation_number=hit.proclamation_number,
            article_number=hit.article_number,
            page_number=hit.page_number,
            verification_status=hit.verification_status,
            amendment_status=hit.amendment_status,
            repeal_status=hit.repeal_status,
            excerpt=hit.excerpt[:400],
            score=hit.score,
            source_url=hit.source_url,
        )
        for hit in search_res.results[:6]
    ]

    doc_ids = list({hit.document_id for hit in search_res.results[:6]})
    related_docs = (
        db.query(LegalDocument).filter(LegalDocument.id.in_(doc_ids)).all()
        if doc_ids
        else []
    )

    if conversation is not None:
        db.add(
            ConversationMessage(
                conversation_id=conversation.id,
                role="user",
                content=question,
                language=detected_lang,
                citations_json=[],
                insufficient_evidence=False,
            )
        )
        db.add(
            ConversationMessage(
                conversation_id=conversation.id,
                role="assistant",
                content=rag.answer,
                language=detected_lang,
                citations_json=[c.model_dump(mode="json") for c in citations],
                insufficient_evidence=rag.insufficient_evidence,
                used_model=rag.used_model,
            )
        )
        conversation.updated_at = datetime.now(timezone.utc)
        db.commit()

    return AssistantAskResponse(
        conversation_id=conversation.id if conversation else None,
        question=question,
        detected_language=detected_lang,
        answer=rag.answer,
        verified_facts=rag.verified_facts,
        interpretation_notes=rag.interpretation_notes,
        missing_evidence=rag.missing_evidence,
        insufficient_evidence=rag.insufficient_evidence,
        disclaimer=rag.disclaimer,
        used_model=rag.used_model,
        citations=citations,
        related_documents=[serialize_document(doc) for doc in related_docs],
    )


def _hit_to_passage(hit: SearchHit) -> GroundedPassage:
    return GroundedPassage(
        document_id=str(hit.document_id),
        title=hit.title,
        document_type=hit.document_type,
        proclamation_number=hit.proclamation_number,
        article_number=hit.article_number,
        page_number=hit.page_number,
        verification_status=hit.verification_status,
        is_demo=hit.is_demo,
        excerpt=hit.excerpt,
        score=hit.score,
        source_url=hit.source_url,
        amendment_status=hit.amendment_status,
        repeal_status=hit.repeal_status,
    )
