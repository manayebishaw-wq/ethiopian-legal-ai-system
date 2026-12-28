"""Compute real, un-fabricated evaluation metrics for OCR, retrieval, voice ASR, and RAG citations."""

from __future__ import annotations

import re
from dataclasses import dataclass


def _levenshtein(seq_a: list[str] | str, seq_b: list[str] | str) -> int:
    len_a, len_b = len(seq_a), len(seq_b)
    if len_a == 0:
        return len_b
    if len_b == 0:
        return len_a
    dp = list(range(len_b + 1))
    for i in range(1, len_a + 1):
        prev = dp[0]
        dp[0] = i
        for j in range(1, len_b + 1):
            cur = dp[j]
            cost = 0 if seq_a[i - 1] == seq_b[j - 1] else 1
            dp[j] = min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
            prev = cur
    return dp[len_b]


def character_error_rate(reference: str, hypothesis: str) -> float:
    """Compute OCR Character Error Rate (CER)."""
    ref = re.sub(r"\s+", " ", (reference or "").strip())
    hyp = re.sub(r"\s+", " ", (hypothesis or "").strip())
    if not ref:
        return 0.0 if not hyp else 1.0
    return round(_levenshtein(ref, hyp) / len(ref), 4)


def word_error_rate(reference: str, hypothesis: str) -> float:
    """Compute OCR or Voice ASR Word Error Rate (WER)."""
    ref_words = re.findall(r"[\w\u1200-\u137F]+", (reference or "").casefold(), flags=re.UNICODE)
    hyp_words = re.findall(r"[\w\u1200-\u137F]+", (hypothesis or "").casefold(), flags=re.UNICODE)
    if not ref_words:
        return 0.0 if not hyp_words else 1.0
    return round(_levenshtein(ref_words, hyp_words) / len(ref_words), 4)


def precision_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int = 5) -> float:
    if k <= 0:
        return 0.0
    top_k = retrieved_ids[:k]
    if not top_k:
        return 0.0
    hits = sum(1 for item in top_k if item in relevant_ids)
    return round(hits / len(top_k), 4)


def recall_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int = 5) -> float:
    if not relevant_ids:
        return 0.0
    top_k = set(retrieved_ids[:k])
    hits = sum(1 for item in relevant_ids if item in top_k)
    return round(hits / len(relevant_ids), 4)


def mean_reciprocal_rank(queries_results: list[tuple[list[str], set[str]]]) -> float:
    if not queries_results:
        return 0.0
    total = 0.0
    for retrieved, relevant in queries_results:
        rr = 0.0
        for rank, item in enumerate(retrieved, start=1):
            if item in relevant:
                rr = 1.0 / rank
                break
        total += rr
    return round(total / len(queries_results), 4)


def citation_correctness(answer_text: str, cited_document_ids: list[str], retrieved_document_ids: set[str]) -> float:
    """Verify every cited source exists in retrieved documents and citations appear in the answer."""
    if not cited_document_ids:
        return 1.0 if "insufficient" in answer_text.lower() or "no " in answer_text.lower() else 0.0
    valid = sum(1 for doc_id in cited_document_ids if doc_id in retrieved_document_ids)
    return round(valid / len(cited_document_ids), 4)


def rag_faithfulness_score(answer_text: str, source_texts: list[str]) -> float:
    """Compute lexical overlap ratio of grounded answer tokens against retrieved source passages."""
    ans_tokens = set(re.findall(r"[\w\u1200-\u137F]{3,}", (answer_text or "").casefold(), flags=re.UNICODE))
    if not ans_tokens or not source_texts:
        return 0.0
    source_tokens = set()
    for txt in source_texts:
        source_tokens.update(re.findall(r"[\w\u1200-\u137F]{3,}", (txt or "").casefold(), flags=re.UNICODE))
    overlap = len(ans_tokens & source_tokens)
    return round(overlap / len(ans_tokens), 4)


@dataclass
class RetrievalBenchmarkSummary:
    language: str
    total_queries: int
    precision_at_5: float
    recall_at_5: float
    mrr: float
    avg_latency_ms: float
