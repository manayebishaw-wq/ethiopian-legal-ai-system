"""Case similarity ranking and comparison (similarities & differences) for Ethiopian judicial decisions."""

from __future__ import annotations

import math

from ai_engine.embeddings.embedder import embed_local_multilingual
from ai_engine.retrieval.hybrid_search import expand_cross_lingual_query, extract_query_tokens
from app.models.orm import CourtCase


def _cosine(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return max(0.0, min(1.0, dot / (na * nb)))


def _case_text(case: CourtCase) -> str:
    parts = [
        case.case_title or "",
        case.subject or "",
        case.court_name or "",
        case.court_level or "",
        case.summary or "",
        (case.judgment_text or "")[:1600],
    ]
    return " ".join(p for p in parts if p).strip()


def score_case_query_match(query: str, case: CourtCase) -> float:
    """Compute cross-lingual factual/legal similarity score between a query string and a CourtCase."""
    expanded = expand_cross_lingual_query(query) or query
    q_vec = embed_local_multilingual(expanded)
    c_vec = embed_local_multilingual(_case_text(case))
    sem = _cosine(q_vec, c_vec)

    tokens = [t.casefold() for t in extract_query_tokens(expanded, max_tokens=12)]
    hay = f"{case.case_number} {case.volume_number or ''} {_case_text(case)}".casefold()
    overlap = sum(1 for tok in tokens if tok in hay) / max(len(tokens), 1)

    ref_boost = 0.0
    for ref in (case.references or []):
        doc = ref.document
        ref_str = " ".join(
            [doc.title if doc else "", doc.proclamation_number if doc and doc.proclamation_number else "", ref.article_number or ""]
        ).casefold()
        if any(tok in ref_str for tok in tokens):
            ref_boost = min(0.25, ref_boost + 0.12)

    return round(min(1.0, 0.55 * sem + 0.35 * overlap + ref_boost), 4)


def compare_court_cases(target: CourtCase, candidates: list[CourtCase], *, limit: int = 5) -> list[dict]:
    """Rank similar court cases and compute explicit similarities and differences against `target`."""
    target_text = _case_text(target)
    target_vec = embed_local_multilingual(expand_cross_lingual_query(target_text) or target_text)
    target_tokens = set(t.casefold() for t in extract_query_tokens(target_text, max_tokens=20))
    target_refs = {
        (ref.document.proclamation_number or ref.document.title if ref.document else str(ref.document_id))
        for ref in (target.references or [])
    }

    scored: list[tuple[float, dict]] = []
    for cand in candidates:
        if cand.id == target.id:
            continue
        cand_text = _case_text(cand)
        cand_vec = embed_local_multilingual(expand_cross_lingual_query(cand_text) or cand_text)
        sem = _cosine(target_vec, cand_vec)
        cand_tokens = set(t.casefold() for t in extract_query_tokens(cand_text, max_tokens=20))
        shared_terms = sorted(target_tokens & cand_tokens)
        lexical = len(shared_terms) / max(len(target_tokens | cand_tokens), 1)

        cand_refs = {
            (ref.document.proclamation_number or ref.document.title if ref.document else str(ref.document_id))
            for ref in (cand.references or [])
        }
        shared_refs = sorted(target_refs & cand_refs)

        same_level = (target.court_level or "").lower() == (cand.court_level or "").lower()
        same_cat = target.category_id is not None and target.category_id == cand.category_id
        same_subject = bool(
            target.subject and cand.subject and target.subject.strip().lower() == cand.subject.strip().lower()
        )

        score = (
            0.50 * sem
            + 0.25 * lexical
            + (0.12 if same_level else 0.0)
            + (0.08 if same_cat else 0.0)
            + (0.10 if shared_refs else 0.0)
        )
        score = round(min(1.0, score), 4)

        similarities: list[str] = []
        differences: list[str] = []

        if same_level:
            similarities.append(f"Both decided at {cand.court_level}.")
        else:
            differences.append(f"Court level differs ({target.court_level} vs. {cand.court_level}).")

        if same_subject:
            similarities.append(f"Same legal subject: {cand.subject}.")
        elif target.subject or cand.subject:
            differences.append(
                f"Subject focus differs ({target.subject or 'unspecified'} vs. {cand.subject or 'unspecified'})."
            )

        if shared_refs:
            similarities.append(f"Shared cited statutory authorities: {', '.join(shared_refs[:4])}.")
        else:
            only_target = sorted(target_refs - cand_refs)
            only_cand = sorted(cand_refs - target_refs)
            if only_target or only_cand:
                differences.append(
                    f"Cites distinct provisions ({', '.join(only_target[:2]) or 'none'} vs. {', '.join(only_cand[:2]) or 'none'})."
                )

        if shared_terms:
            similarities.append(f"Overlapping factual/legal concepts: {', '.join(shared_terms[:6])}.")

        if target.volume_number != cand.volume_number and (target.volume_number or cand.volume_number):
            differences.append(
                f"Reported in different volumes ({target.volume_number or 'unassigned'} vs. {cand.volume_number or 'unassigned'})."
            )
        if target.decision_date != cand.decision_date and (target.decision_date or cand.decision_date):
            differences.append(
                f"Decision date differs ({target.decision_date or 'unspecified'} vs. {cand.decision_date or 'unspecified'})."
            )

        scored.append(
            (
                score,
                {
                    "case": cand,
                    "similarity_score": score,
                    "similarities": similarities or ["Recorded in the Ethiopian judicial decision registry."],
                    "differences": differences or [f"Distinct case record ({target.case_number} vs. {cand.case_number})."],
                },
            )
        )

    scored.sort(key=lambda pair: -pair[0])
    return [item for _, item in scored[:limit]]
