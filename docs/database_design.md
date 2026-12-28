# Database Design — PostgreSQL + pgvector

Schema source of truth: [`backend/app/models/orm.py`](../backend/app/models/orm.py), [`database/schema.sql`](../database/schema.sql), and Alembic migration [`backend/alembic/versions/0001_initial_schema.py`](../backend/alembic/versions/0001_initial_schema.py).

## Normalized Tables

| Table | Purpose | Key Constraints / Indexes |
|---|---|---|
| `roles` | RBAC role definitions (`visitor`, `user`, `researcher`, `admin`, `super_admin`) | Unique `name` |
| `users` | Registered accounts with Argon2id hashes and reset/verify token digests | Unique `email`, FK `role_id -> roles.id` |
| `refresh_tokens` | Rotating session refresh tokens (SHA-256 hashed) | Unique `token_hash`, FK `user_id -> users.id` |
| `categories` | Bilingual (EN/AM) Ethiopian legal categories | Unique `slug` |
| `legal_documents` | Statutory and legal document metadata, status, checksum, OCR metrics | Unique `document_checksum`, indexes on `(document_type, publication_year)` and `(processing_status, verification_status)` |
| `document_categories` | Many-to-many document-to-category mapping | Composite PK `(document_id, category_id)` |
| `document_versions` | Versioned document file history | Unique `(document_id, version_number)` |
| `document_chunks` | Article-aware text passages with page, section, OCR confidence, and `TSVECTOR` | Unique `(document_id, chunk_index)`, GIN on `search_vector`, GIN `pg_trgm` on `content` |
| `document_embeddings` | `pgvector` embeddings (`vector(384)`) linked 1:1 with chunks | Unique `chunk_id`, **HNSW** `vector_cosine_ops` index |
| `cases` | Authentic Ethiopian court decisions | Unique `case_number`, index on `(court_level, decision_date)` |
| `case_references` | Links court cases to cited `legal_documents` and `article_number` | Unique `(case_id, document_id, article_number)` |
| `bookmarks` | Saved documents and court cases per user | Unique `(user_id, document_id)` and `(user_id, case_id)`, check constraint |
| `search_history` | User text/voice search log with language & filters | Index `(user_id, created_at DESC)` |
| `conversations` | Persisted AI Legal Assistant sessions | FK `user_id -> users.id` |
| `conversation_messages` | Turn-by-turn messages, citations JSONB, insufficient-evidence flags | FK `conversation_id -> conversations.id` |
| `processing_jobs` | Document ingestion & OCR job progress/confidence tracking | Index on `document_id`, `status` |
| `audit_logs` | Security and administrative action audit trail | Indexes on `actor_user_id`, `action`, `created_at` |
| `index_meta` | Active embedding model identity & dimension guard | Singleton PK `id` |

## Backup Strategy

Run `scripts/backup_db.ps1` (Windows Task Scheduler) or `pg_dump` in Docker to archive timestamped SQL backups to `database/backups/` with automatic 14-day retention pruning.
