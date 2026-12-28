# REST API Documentation (`/api/v1`)

Interactive OpenAPI documentation is automatically served at `/docs` and `/redoc` when the FastAPI backend is running.

## Authentication (`/api/v1/auth`)
- `POST /auth/register` — Register user (Argon2id hash, issues JWT access + refresh tokens & HTTP-only cookies).
- `POST /auth/login` — Authenticate with email & password (rate-limited, auto-upgrades legacy hashes).
- `POST /auth/refresh` — Rotate refresh token and issue fresh access token.
- `POST /auth/logout` — Revoke refresh token and clear HTTP-only cookies.
- `POST /auth/forgot-password` — Generate time-limited reset token digest.
- `POST /auth/reset-password` — Verify token and set new password.
- `POST /auth/verify-email` — Confirm email verification token.

## Users (`/api/v1/users`)
- `GET /users/me` — Current user profile.
- `PATCH /users/me` — Update `full_name` and `preferred_language` (`en` / `am`).
- `PATCH /users/me/password` — Change password with current password check.
- `GET /users/me/dashboard` — Live personal counts, recent searches, bookmarks, and recent published documents.

## Documents (`/api/v1/documents`)
- `POST /documents/upload` — Admin upload (PDF/scan/text); validates PDF signature/corruption/encryption, runs PyMuPDF/OCR, chunks by article, generates embeddings, creates `ProcessingJob` & `DocumentVersion`.
- `GET /documents` — Paginated published documents with filters (`document_type`, `category`, `language`, `institution`, `year_from`, `year_to`, `verification_status`, `q`, `sort`).
- `GET /documents/{id}` — Full document metadata, chunks, versions, processing jobs, related documents.
- `GET /documents/{id}/file` — Stream original PDF/document file.
- `GET /documents/{id}/pages/{page}` — Page-level extracted text and chunks.
- `GET /documents/{id}/pages/{page}/image` — Rendered PNG preview of PDF page via PyMuPDF.
- `PATCH /documents/{id}` — Admin edit metadata, categories, amendment/repeal status.
- `DELETE /documents/{id}` — Admin delete document and stored files.
- `POST /documents/{id}/reprocess` — Admin re-run OCR and indexing.
- `POST /documents/reindex` — Admin re-embed all chunks when switching embedding backend.

## Search & Voice (`/api/v1/search`)
- `POST /search` — Hybrid vector + FTS + trigram + RRF + reranking search with pagination & sorting.
- `POST /search/transcribe` — Transcribe audio via Whisper and return `{ transcript, detected_language }` for user review before searching.
- `POST /search/voice` — Transcribe audio + execute hybrid search.
- `GET /search/suggestions` — Prefix suggestions from published titles, proclamation numbers, articles, and court cases.
- `POST /search/answer` — Grounded extractive/LLM legal brief.

## AI Legal Assistant (`/api/v1/assistant`)
- `POST /assistant/ask` — Grounded RAG answer with verified citations, separated interpretation notes, insufficient-evidence detection, prompt-injection defense, and disclaimer.
- `GET /assistant/conversations` — List user's saved research sessions.
- `GET /assistant/conversations/{id}` — Fetch conversation messages.
- `DELETE /assistant/conversations/{id}` — Delete conversation.

## Court Cases (`/api/v1/cases`)
- `GET /cases` & `POST /cases/search` — Search Ethiopian court cases (returns `collection_populated: false` notice when unpopulated).
- `GET /cases/{id}` — Court case detail with linked statutory provisions (`case_references`).

## Bookmarks & History
- `GET /bookmarks`, `POST /bookmarks`, `DELETE /bookmarks/{id}`
- `GET /history`, `DELETE /history/{id}`, `DELETE /history`

## Administration (`/api/v1/admin`)
- `GET /admin/dashboard` — Live PostgreSQL counts and top accessed documents.
- `GET /admin/users`, `PATCH /admin/users/{id}` (`super_admin` for role changes).
- `GET /admin/documents`, `GET /admin/processing`, `POST /admin/documents/{id}/reprocess`, `PATCH /admin/documents/{id}/verify`.
- `POST/PATCH/DELETE /admin/categories`, `POST/PATCH/DELETE /admin/cases`.
- `GET /admin/audit-logs`, `GET /admin/config`.
