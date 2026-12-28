"""Hybrid legal search combining pgvector HNSW cosine similarity, PostgreSQL FTS, pg_trgm, RRF, and reranking."""

from __future__ import annotations

import hashlib
import json
import logging
import time
from uuid import UUID

from sqlalchemy import or_, text
from sqlalchemy.orm import Session

from ai_engine.retrieval.hybrid_search import (
    CandidatePassage,
    cross_lingual_expansions,
    expand_cross_lingual_query,
    extract_legal_references,
    extract_query_tokens,
    fuse_and_rerank,
    normalize_legal_query,
)
from app.core.config import get_settings
from app.core.legal_catalogue import extract_volume_number_token, suggest_catalogue_entries
from app.models.orm import CourtCase, DocumentChunk, LegalDocument
from app.models.schemas import SearchFilters, SearchHit, SearchResponse, SearchSuggestionOut
from app.services.cache import cache_get, cache_set
from app.services.embeddings import current_embedding_identity, embed_query, to_vector_literal
from app.services.index_meta import ensure_model_compatible
from app.services.metadata import coerce_document_type, detect_language

logger = logging.getLogger(__name__)


class SearchError(RuntimeError):
    pass


def search_documents(
    db: Session,
    query: str,
    filters: SearchFilters,
    *,
    transcript: str | None = None,
    include_unverified: bool = False,
    organization_id: UUID | None = None,
) -> SearchResponse:
    cleaned = " ".join((query or "").split())
    if len(cleaned) < 2:
        raise ValueError("Enter at least 2 characters.")
    if filters.document_type:
        filters.document_type = coerce_document_type(filters.document_type)

    ensure_model_compatible(db)

    payload = {
        "query": cleaned,
        "filters": filters.model_dump(),
        "model": current_embedding_identity(),
        "include_unverified": include_unverified,
        "organization_id": str(organization_id) if organization_id else None,
        "v": 3,
    }
    cache_key = "search:" + hashlib.sha256(json.dumps(payload, sort_keys=True, default=str).encode()).hexdigest()
    cached = cache_get(cache_key)
    if cached:
        cached["transcript"] = transcript
        return SearchResponse.model_validate(cached)

    response = _search_uncached(
        db,
        cleaned,
        filters,
        transcript,
        include_unverified=include_unverified,
        organization_id=organization_id,
    )
    cache_set(cache_key, response.model_dump(mode="json"))
    return response


def _search_uncached(
    db: Session,
    query: str,
    filters: SearchFilters,
    transcript: str | None,
    *,
    include_unverified: bool = False,
    organization_id: UUID | None = None,
) -> SearchResponse:
    settings = get_settings()
    started = time.perf_counter()
    normalized = normalize_legal_query(query) or query
    expanded_query = expand_cross_lingual_query(normalized) or normalized
    detected_lang = detect_language(query)
    where, params = _filters(filters, include_unverified=include_unverified, organization_id=organization_id)
    use_vector = filters.search_mode in {"advanced", "semantic", "cross_lingual", "custom_ai"}

    by_chunk_id: dict[UUID, CandidatePassage] = {}

    # 1. Vector Similarity Retrieval (unlocked by Advanced / Semantic / Cross-Lingual / Enterprise search modes)
    if use_vector:
        try:
            vec_input = expanded_query if "local" in current_embedding_identity() else normalized
            vec_literal = to_vector_literal(embed_query(vec_input))
            vector_sql = f"""
                SELECT c.id AS id,
                       c.content AS content,
                       d.title AS title,
                       d.proclamation_number AS proclamation_number,
                       c.article_number AS article_number,
                       d.volume_number AS volume_number,
                       1 - (e.embedding <=> CAST(:embedding AS vector)) AS score
                FROM document_embeddings e
                JOIN document_chunks c ON c.id = e.chunk_id
                JOIN legal_documents d ON d.id = c.document_id
                WHERE {where}
                  AND 1 - (e.embedding <=> CAST(:embedding AS vector)) > 0.12
                ORDER BY e.embedding <=> CAST(:embedding AS vector)
                LIMIT 60
            """
            v_params = {**params, "embedding": vec_literal}
            for rank, row in enumerate(db.execute(text(vector_sql), v_params), start=1):
                cid = _as_uuid(row.id)
                by_chunk_id[cid] = CandidatePassage(
                    chunk_id=str(cid),
                    content=row.content,
                    title=row.title,
                    proclamation_number=row.proclamation_number,
                    article_number=row.article_number,
                    volume_number=row.volume_number,
                    vector_rank=rank,
                    vector_score=max(0.0, float(row.score)),
                )
        except Exception as exc:
            logger.exception("Vector search failed")
            db.rollback()
            raise SearchError("Vector search is unavailable. Ensure pgvector is enabled and documents are indexed.") from exc

    # 2. Keyword + Full-Text + Trigram + Cross-Lingual Legal Reference Retrieval
    try:
        kw_sql, kw_params = _keyword_sql(normalized, where)
        for rank, row in enumerate(db.execute(text(kw_sql), {**params, **kw_params}), start=1):
            cid = _as_uuid(row.id)
            kw_score = float(row.score)
            cand = by_chunk_id.get(cid)
            if cand is None:
                by_chunk_id[cid] = CandidatePassage(
                    chunk_id=str(cid),
                    content=row.content,
                    title=row.title,
                    proclamation_number=row.proclamation_number,
                    article_number=row.article_number,
                    volume_number=row.volume_number,
                    keyword_rank=rank,
                    keyword_score=kw_score,
                )
            else:
                cand.keyword_rank = rank
                cand.keyword_score = kw_score
    except Exception:
        logger.exception("Keyword search failed")
        db.rollback()

    took_ms = int((time.perf_counter() - started) * 1000)
    query_suggestions = get_search_suggestions(db, query, limit=6)
    if not by_chunk_id:
        return SearchResponse(
            query=query,
            normalized_query=normalized,
            transcript=transcript,
            language=detected_lang,
            took_ms=took_ms,
            low_confidence=True,
            total_candidates=0,
            page=filters.page,
            limit=filters.limit,
            results=[],
            suggestions=query_suggestions,
        )

    # 3. Result Fusion + Reranking (using cross-lingual token coverage when relevant)
    candidates = list(by_chunk_id.values())
    if settings.reranker_enabled:
        ranked = fuse_and_rerank(
            expanded_query,
            candidates,
            reranker_backend=settings.reranker_backend,
            cross_encoder_model=settings.cross_encoder_model,
        )
    else:
        for cand in candidates:
            cand.final_score = 0.6 * cand.vector_score + 0.4 * min(cand.keyword_score, 1.0)
        candidates.sort(key=lambda c: c.final_score, reverse=True)
        ranked = candidates

    total_candidates = len(ranked)
    best_raw = ranked[0].final_score if ranked else 0.0
    normalizer = max(best_raw, 1e-6)

    offset = (filters.page - 1) * filters.limit
    window = ranked[offset : offset + filters.limit]
    if not window:
        return SearchResponse(
            query=query,
            normalized_query=normalized,
            transcript=transcript,
            language=detected_lang,
            took_ms=took_ms,
            low_confidence=True,
            total_candidates=total_candidates,
            page=filters.page,
            limit=filters.limit,
            results=[],
            suggestions=query_suggestions,
        )

    chunk_ids = [UUID(c.chunk_id) for c in window]
    rows = (
        db.query(DocumentChunk, LegalDocument)
        .join(LegalDocument, DocumentChunk.document_id == LegalDocument.id)
        .filter(DocumentChunk.id.in_(chunk_ids))
        .all()
    )
    pair_map = {chunk.id: (chunk, doc) for chunk, doc in rows}

    # Optional sort by date if requested
    score_lookup = {UUID(c.chunk_id): min(1.0, max(0.0, c.final_score / normalizer)) for c in window}
    hits: list[SearchHit] = []
    for cand in window:
        cid = UUID(cand.chunk_id)
        pair = pair_map.get(cid)
        if not pair:
            continue
        chunk, doc = pair
        hits.append(_hit(chunk, doc, score_lookup[cid], normalized))

    if filters.sort == "newest":
        hits.sort(key=lambda h: (h.year or 0, h.score), reverse=True)
    elif filters.sort == "oldest":
        hits.sort(key=lambda h: (h.year or 9999, -h.score))

    took_ms = int((time.perf_counter() - started) * 1000)
    return SearchResponse(
        query=query,
        normalized_query=normalized,
        transcript=transcript,
        language=detected_lang,
        took_ms=took_ms,
        low_confidence=best_raw < 0.28,
        total_candidates=total_candidates,
        page=filters.page,
        limit=filters.limit,
        results=hits,
        suggestions=query_suggestions,
    )


def get_search_suggestions(db: Session, prefix: str, limit: int = 8) -> list[SearchSuggestionOut]:
    """Return real DB suggestions (titles, proclamations, volumes, articles, cases) plus official Ethiopian catalogue entries."""
    term = (prefix or "").strip()
    if len(term) < 2:
        return []
    like = f"%{term}%"
    vol_token = extract_volume_number_token(term)
    suggestions: list[SearchSuggestionOut] = []
    seen_texts: set[str] = set()

    doc_filters = [
        LegalDocument.title.ilike(like),
        LegalDocument.proclamation_number.ilike(like),
        LegalDocument.volume_number.ilike(like),
        LegalDocument.gazette_issue.ilike(like),
    ]
    if vol_token:
        doc_filters.append(LegalDocument.volume_number.ilike(f"%{vol_token}%"))

    docs = (
        db.query(LegalDocument)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
            or_(*doc_filters),
        )
        .order_by(LegalDocument.access_count.desc())
        .limit(limit)
        .all()
    )
    for doc in docs:
        if doc.volume_number and (term.lower() in doc.volume_number.lower() or (vol_token and vol_token in doc.volume_number)):
            label = f"{doc.volume_number} — {doc.title}"
            kind = "volume"
        elif doc.proclamation_number and term.lower() in doc.proclamation_number.lower():
            label = f"{doc.proclamation_number} — {doc.title}"
            kind = "proclamation"
        else:
            label = doc.title
            kind = "title"
        if label not in seen_texts:
            seen_texts.add(label)
            suggestions.append(
                SearchSuggestionOut(
                    text=label,
                    kind=kind,
                    document_id=doc.id,
                    proclamation_number=doc.proclamation_number,
                    volume_number=doc.volume_number,
                    indexed=True,
                    effective_clause=doc.effective_date_rule,
                )
            )

    chunks = (
        db.query(DocumentChunk, LegalDocument)
        .join(LegalDocument, DocumentChunk.document_id == LegalDocument.id)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
            DocumentChunk.article_number.ilike(like),
        )
        .limit(4)
        .all()
    )
    for chunk, doc in chunks:
        label = f"{chunk.article_number} · {doc.title}"
        if label not in seen_texts:
            seen_texts.add(label)
            suggestions.append(
                SearchSuggestionOut(
                    text=label,
                    kind="article",
                    document_id=doc.id,
                    proclamation_number=doc.proclamation_number,
                    volume_number=doc.volume_number,
                    indexed=True,
                    effective_clause=doc.effective_date_rule,
                )
            )

    cases = (
        db.query(CourtCase)
        .filter(
            or_(
                CourtCase.case_number.ilike(like),
                CourtCase.case_title.ilike(like),
                CourtCase.volume_number.ilike(like),
            )
        )
        .limit(4)
        .all()
    )
    for case in cases:
        vol_prefix = f"{case.volume_number} · " if case.volume_number else ""
        label = f"{vol_prefix}{case.case_number} — {case.case_title}"
        if label not in seen_texts:
            seen_texts.add(label)
            suggestions.append(
                SearchSuggestionOut(
                    text=label,
                    kind="case",
                    document_id=case.judgment_document_id,
                    volume_number=case.volume_number,
                    indexed=True,
                )
            )

    indexed_procs = {
        (row[0] or "").strip().lower(): row[1]
        for row in db.query(LegalDocument.proclamation_number, LegalDocument.id)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
            LegalDocument.proclamation_number.is_not(None),
        )
        .all()
    }
    for entry in suggest_catalogue_entries(term, limit=limit):
        proc = entry.get("proclamation_number")
        matched_doc_id = indexed_procs.get((proc or "").lower()) if proc else None
        is_indexed = matched_doc_id is not None
        kind = {"codes": "code", "negarit_gazeta": "proclamation", "cassation": "cassation"}.get(
            entry["section"], "title"
        )
        suffix = f" ({proc})" if proc else f" ({entry['volume_number']})"
        label = f"{entry['title_en']}{suffix}"
        if label not in seen_texts:
            seen_texts.add(label)
            suggestions.append(
                SearchSuggestionOut(
                    text=label,
                    kind=kind,
                    document_id=matched_doc_id,
                    proclamation_number=proc,
                    volume_number=entry["volume_number"],
                    category_slug=entry["category_slug"],
                    indexed=is_indexed,
                    effective_clause=entry["effective_clause"],
                    note=(
                        "Indexed full text available."
                        if is_indexed
                        else "Official Ethiopian legal reference — upload verified PDF via Admin to index full articles."
                    ),
                )
            )

    return suggestions[:limit]


def _hit(chunk: DocumentChunk, document: LegalDocument, score: float, query: str) -> SearchHit:
    parts = [document.title]
    if document.proclamation_number:
        parts.append(document.proclamation_number)
    if document.volume_number:
        parts.append(document.volume_number)
    if chunk.article_number:
        parts.append(chunk.article_number)
    parts.append(f"p. {chunk.page_number}")
    return SearchHit(
        chunk_id=chunk.id,
        document_id=document.id,
        title=document.title,
        proclamation_number=document.proclamation_number,
        year=document.publication_year,
        volume_number=document.volume_number,
        gazette_issue=document.gazette_issue,
        institution=document.institution,
        document_type=document.document_type,
        language=document.language,
        excerpt=_excerpt(chunk.content, query),
        page_number=chunk.page_number,
        article_number=chunk.article_number,
        article_ref=chunk.article_number,
        section_title=chunk.section_title,
        citation=", ".join(parts),
        score=round(float(score), 4),
        verification_status=document.verification_status,
        amendment_status=document.amendment_status,
        repeal_status=document.repeal_status,
        effective_date_rule=document.effective_date_rule,
        is_demo=document.is_demo,
        source_url=f"/api/v1/documents/{document.id}/file",
        reader_url=f"/documents/{document.id}?page={chunk.page_number}&q={query}",
    )


def _excerpt(content: str, query: str, limit: int = 700) -> str:
    if len(content) <= limit:
        return content
    lowered = content.casefold()
    index = -1
    for token in extract_query_tokens(query):
        found = lowered.find(token.casefold())
        if found >= 0:
            index = found
            break
    if index < 0:
        return content[:limit].rstrip() + "…"
    start = max(0, index - 180)
    end = min(len(content), start + limit)
    prefix = "…" if start else ""
    suffix = "…" if end < len(content) else ""
    return prefix + content[start:end].strip() + suffix


def _filters(
    filters: SearchFilters,
    *,
    include_unverified: bool,
    organization_id: UUID | None = None,
) -> tuple[str, dict]:
    clauses = ["d.is_archived = FALSE"]
    if include_unverified:
        clauses.append("d.processing_status IN ('published', 'indexed', 'needs_review', 'ready')")
    else:
        clauses.append("d.processing_status IN ('published', 'ready')")

    params: dict = {}
    scope = filters.collection_scope or "public"
    if scope == "private" and organization_id is not None:
        clauses.append("d.organization_id = CAST(:org_id AS uuid)")
        params["org_id"] = str(organization_id)
    elif scope == "all" and organization_id is not None:
        clauses.append("(coalesce(d.visibility, 'public') = 'public' OR d.organization_id = CAST(:org_id AS uuid))")
        params["org_id"] = str(organization_id)
    else:
        clauses.append("coalesce(d.visibility, 'public') = 'public'")
    if filters.document_type:
        clauses.append("d.document_type = :document_type")
        params["document_type"] = filters.document_type
    if filters.category:
        clauses.append(
            "EXISTS (SELECT 1 FROM document_categories dc JOIN categories cat ON cat.id = dc.category_id "
            "WHERE dc.document_id = d.id AND (cat.slug = :category OR CAST(cat.id AS text) = :category))"
        )
        params["category"] = filters.category
    if filters.language:
        clauses.append("d.language = :language")
        params["language"] = filters.language
    if filters.institution:
        clauses.append("d.institution = :institution")
        params["institution"] = filters.institution[:300]
    if filters.volume:
        vol_raw = " ".join(filters.volume.split()).strip()[:64]
        vol_num = extract_volume_number_token(vol_raw)
        if vol_num:
            clauses.append(
                "(d.volume_number ILIKE :volume_like OR d.gazette_issue ILIKE :volume_like OR d.volume_number ILIKE :volume_num_like)"
            )
            params["volume_num_like"] = f"%{vol_num}%"
        else:
            clauses.append("(d.volume_number ILIKE :volume_like OR d.gazette_issue ILIKE :volume_like)")
        params["volume_like"] = f"%{vol_raw}%"
    if filters.year_from is not None:
        clauses.append("d.publication_year >= :year_from")
        params["year_from"] = filters.year_from
    if filters.year_to is not None:
        clauses.append("d.publication_year <= :year_to")
        params["year_to"] = filters.year_to
    if filters.verification_status:
        clauses.append("d.verification_status = :verification_status")
        params["verification_status"] = filters.verification_status
    if filters.source_kind == "court_decision":
        clauses.append("d.document_type IN ('judgment', 'case')")
    elif filters.source_kind == "legislation":
        clauses.append("d.document_type NOT IN ('judgment', 'case')")

    return " AND ".join(clauses), params


def _keyword_sql(query: str, where: str) -> tuple[str, dict]:
    tokens = extract_query_tokens(query, max_tokens=8)
    cross_tokens = cross_lingual_expansions(query, max_terms=6)
    combined_tokens = list(dict.fromkeys([*tokens, *cross_tokens]))[:12]
    refs = extract_legal_references(query)
    params: dict = {"q": query}
    matchers = [
        "c.search_vector @@ plainto_tsquery('simple', :q)",
        "c.content ILIKE :q_like",
        "d.title ILIKE :q_like",
        "d.proclamation_number ILIKE :q_like",
        "d.volume_number ILIKE :q_like",
        "d.gazette_issue ILIKE :q_like",
        "c.article_number ILIKE :q_like",
        "similarity(c.content, :q) > 0.08",
    ]
    params["q_like"] = f"%{query[:120]}%"
    for idx, tok in enumerate(combined_tokens):
        key = f"tok_{idx}"
        params[key] = f"%{tok}%"
        matchers.append(f"c.content ILIKE :{key}")
        matchers.append(f"d.title ILIKE :{key}")
        matchers.append(f"d.volume_number ILIKE :{key}")

    for idx, ref in enumerate(refs[:4]):
        key = f"ref_{idx}"
        params[key] = f"%{ref}%"
        matchers.append(f"c.article_number ILIKE :{key}")
        matchers.append(f"d.proclamation_number ILIKE :{key}")
        matchers.append(f"d.volume_number ILIKE :{key}")

    sql = f"""
        SELECT c.id AS id,
               c.content AS content,
               d.title AS title,
               d.proclamation_number AS proclamation_number,
               c.article_number AS article_number,
               d.volume_number AS volume_number,
               (
                   ts_rank_cd(coalesce(c.search_vector, to_tsvector('simple', '')), plainto_tsquery('simple', :q)) * 1.4
                   + similarity(c.content, :q)
                   + CASE WHEN coalesce(d.proclamation_number, '') ILIKE :q_like THEN 0.45 ELSE 0.0 END
                   + CASE WHEN coalesce(c.article_number, '') ILIKE :q_like THEN 0.45 ELSE 0.0 END
                   + CASE WHEN coalesce(d.volume_number, '') ILIKE :q_like THEN 0.45 ELSE 0.0 END
               ) AS score
        FROM document_chunks c
        JOIN legal_documents d ON d.id = c.document_id
        WHERE {where}
          AND ({' OR '.join(matchers)})
        ORDER BY score DESC
        LIMIT 60
    """
    return sql, params


def _as_uuid(value) -> UUID:
    return value if isinstance(value, UUID) else UUID(str(value))
