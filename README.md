# ⚖ Mizan — AI-Powered Ethiopian Legal Document Search & Case Retrieval System

**Mizan** (Amharic for "balance/justice" — ሚዛን) is a full-stack bilingual (**English & Amharic**) legal intelligence platform built with Next.js 14, Flutter, FastAPI, PostgreSQL + pgvector, PyMuPDF + Tesseract/EasyOCR, Whisper speech recognition, and grounded LlamaIndex RAG.

## Architecture & Modules

- **`web/`** — Next.js 14 App Router + TypeScript + Tailwind CSS (Navy Blue, White, Gold & Teal design system), animated Lady Justice hero backdrop (`/media/hero-justice-frame.jpg` + optional `/media/hero-bg.mp4`), React Hook Form + Zod validation, TanStack Query, EN/AM i18n, public portal, PDF/page reader, user `/dashboard/*`, and `/admin` governance console.
- **`mobile/`** — Flutter Material 3 app using Riverpod, Dio, `FlutterSecureStorage`, Whisper voice recording + transcript preview, PDF/article viewing, AI assistant, court cases, and bookmarks.
- **`backend/`** — FastAPI REST API (`/api/v1/`), SQLAlchemy 2.0, Alembic migrations, Argon2id password hashing, JWT access + rotating refresh tokens, HTTP-only cookies, 5-role RBAC, SlowAPI rate limiting, and audit logs.
- **`ai-engine/`** — Modular `ingestion/` (PDF validation, PyMuPDF extraction, Amharic/English OCR, article-aware chunking), `embeddings/`, `retrieval/` (pgvector HNSW + FTS + trigram + RRF + reranking), `voice/`, `rag/` (prompt-injection defense + grounded citations), and `evaluation/` (CER, WER, Precision@K, Recall@K, MRR, faithfulness).
- **`database/`** — Normalized PostgreSQL + pgvector schema (`schema.sql`, `seed.sql`, `migrations/`).
- **`datasets/` & `storage/`** — Raw/processed dataset directories, evaluation benchmark, and persistent original/processed document storage.
- **`docs/`** — Architecture, database design, API documentation, requirements, and testing documentation.

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

- Web UI: `http://localhost:3000`
- API Docs: `http://localhost:8000/docs`
- Default Admin: `admin@legal.et` / `ChangeMe123!` (change via `ADMIN_EMAIL` / `ADMIN_PASSWORD`)

## Local Development (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\dev-start.ps1
```

## Testing & Evaluation

```powershell
# Backend unit & PostgreSQL integration tests
cd backend
.\.venv\Scripts\python.exe -m pytest tests/test_units.py tests/test_integration.py -v

# Retrieval & RAG evaluation benchmark (English & Amharic)
cd ..
.\backend\.venv\Scripts\python.exe scripts\run_evaluation.py

# Web TypeScript check & production build
cd web
npx tsc --noEmit
npm run build
```

See [docs/testing.md](docs/testing.md) and [docs/api_documentation.md](docs/api_documentation.md) for full details.
