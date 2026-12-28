# Testing & AI Evaluation Guide

## 1. Backend Unit & PostgreSQL Integration Tests
Run inside `backend/` with a PostgreSQL + pgvector test instance (`TEST_DATABASE_URL`):
```bash
pytest tests/test_units.py tests/test_integration.py -v
```

Coverage includes:
- Metadata extraction, article-aware English & Amharic chunking
- Argon2id password hashing and legacy hash verification
- PDF validation rejecting 0-byte, corrupt, and encrypted PDFs
- Hybrid retrieval reranking and exact article citation boost
- RAG prompt-injection sanitization & insufficient-evidence responses
- Auth registration, refresh rotation, logout revocation, and RBAC authorization
- Verification/publish gates, PyMuPDF page text & PNG rendering, court cases, bookmarks, history, and real admin analytics

## 2. Web TypeScript & Production Build Verification
Run inside `web/`:
```bash
npx tsc --noEmit
npm run build
```

## 3. Mobile Verification
Run inside `mobile/`:
```bash
flutter pub get
flutter analyze
flutter test
```

## 4. Retrieval & RAG Evaluation Benchmark
`datasets/metadata/benchmark_questions.json` defines manually reviewed English and Amharic queries evaluated via:
```bash
python scripts/run_evaluation.py
```
This outputs real measured Precision@5, Recall@5, MRR, retrieval latency (ms), citation correctness, and RAG lexical faithfulness separated by language (`en` and `am`).
