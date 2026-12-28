"""Run real, un-fabricated retrieval and RAG faithfulness evaluation separated by language (EN vs AM)."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT))

import app  # noqa: E402, F401  (registers ai_engine)
from ai_engine.evaluation.metrics import (  # noqa: E402
    citation_correctness,
    mean_reciprocal_rank,
    precision_at_k,
    rag_faithfulness_score,
    recall_at_k,
)
from app.core.database import SessionLocal, init_db  # noqa: E402
from app.models.schemas import AssistantAskRequest, SearchFilters  # noqa: E402
from app.services.answers import ask_legal_assistant  # noqa: E402
from app.services.search import search_documents  # noqa: E402


def main() -> None:
    bench_path = ROOT / "datasets" / "metadata" / "benchmark_questions.json"
    data = json.loads(bench_path.read_text(encoding="utf-8"))
    queries = data["queries"]

    init_db()
    by_lang: dict[str, list[dict]] = {"en": [], "am": []}
    for q in queries:
        by_lang.setdefault(q["language"], []).append(q)

    report: dict = {"benchmark": str(bench_path.name), "languages": {}}
    with SessionLocal() as db:
        for lang, items in by_lang.items():
            if not items:
                continue
            p_scores, r_scores, latencies, mrr_inputs, cit_scores, faith_scores = [], [], [], [], [], []
            for item in items:
                expected = set(item["expected_proclamation_numbers"])
                t0 = time.perf_counter()
                res = search_documents(db, item["question"], SearchFilters(limit=5))
                latencies.append((time.perf_counter() - t0) * 1000.0)
                retrieved = [h.proclamation_number or str(h.document_id) for h in res.results]
                p_scores.append(precision_at_k(retrieved, expected, k=5))
                r_scores.append(recall_at_k(retrieved, expected, k=5))
                mrr_inputs.append((retrieved, expected))

                rag = ask_legal_assistant(db, AssistantAskRequest(question=item["question"], language=lang))
                retrieved_doc_ids = {str(h.document_id) for h in res.results}
                cited_doc_ids = [str(c.document_id) for c in rag.citations]
                cit_scores.append(citation_correctness(rag.answer, cited_doc_ids, retrieved_doc_ids))
                faith_scores.append(rag_faithfulness_score(rag.answer, [h.excerpt for h in res.results]))

            report["languages"][lang] = {
                "queries": len(items),
                "precision_at_5": round(sum(p_scores) / len(p_scores), 4),
                "recall_at_5": round(sum(r_scores) / len(r_scores), 4),
                "mrr": mean_reciprocal_rank(mrr_inputs),
                "avg_latency_ms": round(sum(latencies) / len(latencies), 2),
                "citation_correctness": round(sum(cit_scores) / len(cit_scores), 4),
                "rag_lexical_faithfulness": round(sum(faith_scores) / len(faith_scores), 4),
            }

    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
