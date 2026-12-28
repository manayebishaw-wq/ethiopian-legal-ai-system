"""Query normalization, exact legal reference extraction, RRF fusion, and hybrid reranking."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass

logger = logging.getLogger(__name__)
_cross_encoder = None

_STOPWORDS_EN = {
    "what", "does", "the", "say", "about", "is", "are", "in", "of", "for", "to", "a", "an",
    "and", "or", "on", "with", "how", "can", "under", "ethiopian", "law", "legal",
}

# Bilingual legal bridge so Amharic queries retrieve English legal text and English queries retrieve Amharic text.
_CROSS_LINGUAL_PAIRS: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("አዋጅ", "አዋጆች"), ("proclamation", "proclamations")),
    (("ደንብ", "ደንቦች"), ("regulation", "regulations")),
    (("መመሪያ",), ("directive", "directives")),
    (("ሕገ መንግሥት", "ሕገ-መንግሥት", "ህገ መንግስት"), ("constitution", "constitutional")),
    (("ወንጀል", "የወንጀል ሕግ", "የወንጀል"), ("criminal", "offence", "penal")),
    (("ፍትሐ ብሔር", "የፍትሐ ብሔር"), ("civil", "civil code")),
    (("ንግድ", "የንግድ ሕግ"), ("commercial", "business")),
    (("ቤተሰብ", "የቤተሰብ ሕግ"), ("family", "marriage")),
    (("ባሕር", "የባሕር ሕግ"), ("maritime",)),
    (("ሥነ-ሥርዓት", "ሥነ ሥርዓት"), ("procedure", "procedural")),
    (("አንቀጽ",), ("article",)),
    (("ሰበር", "ሰበር ችሎት", "ሰበር ሰሚ"), ("cassation", "division")),
    (("ጠቅላይ ፍርድ ቤት", "ፍርድ ቤት", "ፍርድ ቤቶች"), ("supreme court", "court", "courts")),
    (("ፍርድ", "ውሳኔ"), ("judgment", "decision", "holding")),
    (("ፌዴራል ነጋሪት ጋዜጣ", "ነጋሪት ጋዜጣ"), ("federal negarit gazeta", "negarit gazeta")),
    (("ይግባኝ",), ("appeal", "appellate")),
    (("ዋስትና",), ("bail", "guarantee")),
    (("ቅጣት",), ("punishment", "penalty", "sentence")),
    (("ማስረጃ",), ("evidence", "proof")),
    (("ሥልጣን", "ስልጣን"), ("jurisdiction", "authority")),
    (("ግብር", "ታክስ"), ("tax", "income tax")),
    (("ሠራተኛ", "አሠሪና ሠራተኛ"), ("employment", "labour", "worker")),
    (("መሬት", "ገጠር መሬት"), ("land", "rural land", "expropriation")),
    (("ሳይበር", "ኮምፒውተር ወንጀል"), ("cyber", "computer crime")),
    (("ሽብር", "የሽብር ወንጀል"), ("terrorism",)),
    (("የጥላቻ ንግግር",), ("hate speech",)),
    (("ቅጽ",), ("volume", "vol")),
    (("የተሻረ", "መሻር"), ("repealed", "repeal")),
    (("የተሻሻለ", "ማሻሻል"), ("amended", "amendment")),
    (("ድምፅ", "የድምፅ"), ("voice", "speech")),
    (("ፍለጋ",), ("search", "retrieval")),
    (("መዝገብ", "ሰነድ"), ("record", "document", "catalogue")),
)

_LEGAL_REF_RE = re.compile(
    r"(?:article|art\.?|አንቀጽ|proclamation|proc\.?|አዋጅ|regulation|ደንብ|case|volume|vol\.?|ቅጽ)\s*(?:no\.?|ቁጥር)?\s*([A-Za-z0-9/\-]+)",
    re.IGNORECASE,
)


def cross_lingual_expansions(query: str, max_terms: int = 8) -> list[str]:
    """Return counterpart Amharic/English legal equivalents detected in `query` for cross-lingual retrieval."""
    folded = (query or "").casefold()
    expansions: list[str] = []
    seen: set[str] = set()
    for am_terms, en_terms in _CROSS_LINGUAL_PAIRS:
        hit_am = any(term in folded for term in am_terms)
        hit_en = any(term in folded for term in en_terms)
        if hit_am and not hit_en:
            for t in en_terms:
                if t not in seen:
                    seen.add(t)
                    expansions.append(t)
        elif hit_en and not hit_am:
            for t in am_terms:
                if t not in seen:
                    seen.add(t)
                    expansions.append(t)
        if len(expansions) >= max_terms:
            break
    return expansions[:max_terms]


def expand_cross_lingual_query(query: str) -> str:
    """Append bilingual counterpart terms to a normalized query for cross-language AM <-> EN matching."""
    base = normalize_legal_query(query)
    if not base:
        return ""
    extra = cross_lingual_expansions(base)
    if not extra:
        return base
    return f"{base} {' '.join(extra)}"


@dataclass
class CandidatePassage:
    chunk_id: str
    content: str
    title: str
    proclamation_number: str | None
    article_number: str | None
    volume_number: str | None = None
    vector_rank: int | None = None
    keyword_rank: int | None = None
    vector_score: float = 0.0
    keyword_score: float = 0.0
    rrf_score: float = 0.0
    final_score: float = 0.0


def normalize_legal_query(query: str) -> str:
    """Normalize whitespace, punctuation noise, and Ethiopic punctuation while keeping search terms intact."""
    cleaned = (query or "").replace("\u1361", " ").replace("\u1362", " ").replace("\u1363", " ")
    cleaned = re.sub(r"[?!\"'()\[\]{}]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def extract_query_tokens(query: str, max_tokens: int = 10) -> list[str]:
    """Extract informative tokens in English or Amharic for keyword matching and snippet centering."""
    seen: list[str] = []
    seen_lower: set[str] = set()
    for token in re.findall(r"[\w\u1200-\u137F]+", query or "", flags=re.UNICODE):
        folded = token.casefold()
        if len(token) < 2 or folded in _STOPWORDS_EN or folded in seen_lower:
            continue
        seen_lower.add(folded)
        seen.append(token)
        if len(seen) >= max_tokens:
            break
    if not seen:
        for token in re.findall(r"[\w\u1200-\u137F]+", query or "", flags=re.UNICODE):
            if len(token) >= 2 and token.casefold() not in seen_lower:
                seen_lower.add(token.casefold())
                seen.append(token)
    return seen


def extract_legal_references(query: str) -> list[str]:
    """Identify explicit article/proclamation/case numbers in a user query."""
    refs: list[str] = []
    for match in _LEGAL_REF_RE.finditer(query or ""):
        val = match.group(1).strip()
        if val and val not in refs:
            refs.append(val)
    return refs


def fuse_and_rerank(
    query: str,
    candidates: list[CandidatePassage],
    *,
    reranker_backend: str = "hybrid",
    cross_encoder_model: str = "BAAI/bge-reranker-v2-m3",
    rrf_k: int = 60,
) -> list[CandidatePassage]:
    """Fuse vector + keyword ranks via Reciprocal Rank Fusion and apply lexical/cross-encoder reranking."""
    if not candidates:
        return []

    tokens = [t.casefold() for t in extract_query_tokens(query)]
    refs = [r.casefold() for r in extract_legal_references(query)]

    for cand in candidates:
        rrf = 0.0
        if cand.vector_rank is not None:
            rrf += 0.60 * (1.0 / (rrf_k + cand.vector_rank))
        if cand.keyword_rank is not None:
            rrf += 0.40 * (1.0 / (rrf_k + cand.keyword_rank))
        cand.rrf_score = rrf

        # Deterministic hybrid score combining normalized vector, keyword, RRF, and exact citation match
        haystack = (
            f"{cand.title} {cand.proclamation_number or ''} {cand.article_number or ''} "
            f"{cand.volume_number or ''} {cand.content}"
        ).casefold()
        token_hits = sum(1 for tok in tokens if tok in haystack)
        coverage = token_hits / max(len(tokens), 1)
        exact_ref_boost = 0.0
        if refs:
            for ref in refs:
                if (
                    (cand.article_number and ref in cand.article_number.casefold())
                    or (cand.proclamation_number and ref in cand.proclamation_number.casefold())
                    or (cand.volume_number and ref in cand.volume_number.casefold())
                    or (ref in cand.content.casefold())
                ):
                    exact_ref_boost += 0.25

        cand.final_score = (
            0.42 * cand.vector_score
            + 0.33 * min(cand.keyword_score, 1.0)
            + 0.15 * (rrf * rrf_k)
            + 0.10 * coverage
            + exact_ref_boost
        )

    if reranker_backend == "cross_encoder":
        try:
            _apply_cross_encoder(query, candidates, model_name=cross_encoder_model)
        except Exception as exc:
            logger.warning("Cross-encoder reranking unavailable (%s); using hybrid score", exc)

    candidates.sort(key=lambda c: c.final_score, reverse=True)
    return candidates


def _apply_cross_encoder(query: str, candidates: list[CandidatePassage], *, model_name: str) -> None:
    global _cross_encoder
    from sentence_transformers import CrossEncoder

    if _cross_encoder is None:
        _cross_encoder = CrossEncoder(model_name)
    pairs = [(query, c.content[:1200]) for c in candidates[:25]]
    scores = _cross_encoder.predict(pairs)
    for cand, score in zip(candidates[:25], scores):
        # Blend cross-encoder logit sigmoid approximation with exact citation boost
        cand.final_score = 0.75 * float(score) + 0.25 * cand.final_score
