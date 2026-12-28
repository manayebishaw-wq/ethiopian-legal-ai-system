# System Architecture — AI-Powered Ethiopian Legal Document Search & Case Retrieval

## 1. High-Level Overview

Mizan is a modular full-stack platform composed of five cooperating layers:

1. **Web Client (`web/` — Next.js 14 App Router, TypeScript, Tailwind CSS)**
   - Public research portal (`/`, `/search`, `/documents`, `/documents/[id]`, `/categories`, `/cases`, `/assistant`, `/voice`, `/about`, `/contact`).
   - Authenticated researcher workspace (`/dashboard/*`) with bookmarks, search history, saved conversations, profile, and EN/AM preferences.
   - Administrator console (`/admin`) with live PostgreSQL overview analytics, upload & OCR review queue, verification/publishing gate, court case import, category management, RBAC user management, audit logs, and system configuration.
2. **Mobile Client (`mobile/` — Flutter, Material 3, Riverpod, Dio, Secure Storage)**
   - Cross-platform Android/iOS app sharing the exact `/api/v1/` contracts.
   - Includes search, Whisper voice recording + transcript review, AI assistant, court case viewer, PDF/article reader, bookmarks, and bilingual EN/AM UI.
3. **Backend REST API (`backend/` — FastAPI, SQLAlchemy 2.0, Alembic, Argon2id, SlowAPI)**
   - Enforces authentication (JWT access + rotating refresh tokens + HTTP-only cookies), 5-tier RBAC (`visitor`, `user`, `researcher`, `admin`, `super_admin`), rate limiting, security headers, and audit logging.
4. **AI & NLP Engine (`ai-engine/`)**
   - `ingestion/`: PyMuPDF validation (signature, corruption, encryption checks), page-level text extraction, Tesseract/EasyOCR fallback for Amharic & English scans, metadata parsing, and article-aware chunking preserving page, section, article, and OCR confidence provenance.
   - `embeddings/`: Pluggable multilingual vector generation (`local-multilingual-ngram-v2`, SentenceTransformers `multilingual-e5` / `BGE-M3`, OpenAI).
   - `retrieval/`: Language detection, query normalization, pgvector HNSW cosine search + PostgreSQL `tsvector` + `pg_trgm` + RRF + citation-aware/cross-encoder reranking.
   - `voice/`: Whisper / HuggingFace / OpenAI audio transcription with language detection and editable review before search.
   - `rag/`: Prompt-injection-hardened grounded RAG assistant using LlamaIndex `TextNode` structures and strict citation validation.
   - `evaluation/`: Automated CER, WER, Precision@K, Recall@K, MRR, citation correctness, and RAG faithfulness metrics.
5. **Data & Storage Tier (`database/`, `storage/`)**
   - PostgreSQL 16/17 with `pgvector` (HNSW cosine index) and `pg_trgm`.
   - Persistent `storage/original_documents/` and `storage/processed_documents/` directories.

## 2. Verification & Authenticity Policy

- Documents processed by OCR or with low OCR confidence land in `needs_review` and are **never auto-published** on failure.
- Court cases are strictly separated from statutory legislation (`cases` vs `legal_documents`), and unpopulated case collections report an explicit empty-collection notice rather than synthetic decisions.
