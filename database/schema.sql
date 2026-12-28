-- Ethiopian Legal Document Search and Case Information Retrieval System
-- Canonical PostgreSQL + pgvector Schema (Phase 2)

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(40) NOT NULL UNIQUE,
    description VARCHAR(300) NOT NULL DEFAULT '',
    permissions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL UNIQUE,
    full_name VARCHAR(200) NOT NULL DEFAULT '',
    hashed_password VARCHAR(255) NOT NULL,
    role_id UUID REFERENCES roles(id) ON DELETE SET NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    preferred_language VARCHAR(8) NOT NULL DEFAULT 'en',
    email_verified BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    verification_token_hash VARCHAR(128),
    reset_token_hash VARCHAR(128),
    reset_token_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    user_agent VARCHAR(300),
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) NOT NULL UNIQUE,
    name_en VARCHAR(200) NOT NULL,
    name_am VARCHAR(200) NOT NULL,
    description_en TEXT,
    description_am TEXT,
    icon VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS legal_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    document_type VARCHAR(40) NOT NULL DEFAULT 'other',
    proclamation_number VARCHAR(120),
    publication_year INTEGER,
    volume_number VARCHAR(64),
    gazette_issue VARCHAR(120),
    institution VARCHAR(300),
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    publication_date DATE,
    effective_date DATE,
    effective_date_rule VARCHAR(500),
    amendment_status VARCHAR(64) NOT NULL DEFAULT 'original',
    repeal_status VARCHAR(64) NOT NULL DEFAULT 'in_force',
    source_url VARCHAR(1000),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'unverified',
    processing_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    source_filename VARCHAR(300) NOT NULL,
    original_file_path VARCHAR(500) NOT NULL,
    processed_file_path VARCHAR(500),
    document_checksum VARCHAR(64) NOT NULL UNIQUE,
    page_count INTEGER NOT NULL DEFAULT 0,
    ocr_confidence DOUBLE PRECISION,
    extraction_method VARCHAR(64),
    error_message VARCHAR(1000),
    notice VARCHAR(500),
    summary TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    access_count INTEGER NOT NULL DEFAULT 0,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_categories (
    document_id UUID NOT NULL REFERENCES legal_documents(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (document_id, category_id)
);

CREATE TABLE IF NOT EXISTS document_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES legal_documents(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL DEFAULT 1,
    document_checksum VARCHAR(64) NOT NULL,
    original_file_path VARCHAR(500) NOT NULL,
    change_summary VARCHAR(500),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_doc_version_num UNIQUE (document_id, version_number)
);

CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES legal_documents(id) ON DELETE CASCADE,
    version_id UUID REFERENCES document_versions(id) ON DELETE SET NULL,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    page_number INTEGER NOT NULL DEFAULT 1,
    article_number VARCHAR(120),
    section_title VARCHAR(300),
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    ocr_confidence DOUBLE PRECISION,
    extraction_method VARCHAR(64) NOT NULL DEFAULT 'pymupdf',
    source_reference VARCHAR(500),
    search_vector TSVECTOR,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_document_chunk_position UNIQUE (document_id, chunk_index)
);

CREATE TABLE IF NOT EXISTS document_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chunk_id UUID NOT NULL UNIQUE REFERENCES document_chunks(id) ON DELETE CASCADE,
    embedding_model VARCHAR(200) NOT NULL,
    embedding_dim INTEGER NOT NULL DEFAULT 384,
    embedding vector(384) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    court_name VARCHAR(300) NOT NULL,
    court_level VARCHAR(120) NOT NULL,
    volume_number VARCHAR(64),
    case_number VARCHAR(120) NOT NULL UNIQUE,
    decision_date DATE,
    case_title VARCHAR(500) NOT NULL,
    subject VARCHAR(300),
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    summary TEXT,
    judgment_document_id UUID REFERENCES legal_documents(id) ON DELETE SET NULL,
    judgment_text TEXT,
    source_url VARCHAR(1000),
    verification_status VARCHAR(32) NOT NULL DEFAULT 'unverified',
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS case_references (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES legal_documents(id) ON DELETE CASCADE,
    article_number VARCHAR(120),
    notes VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_case_doc_article UNIQUE (case_id, document_id, article_number)
);

CREATE TABLE IF NOT EXISTS bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_id UUID REFERENCES legal_documents(id) ON DELETE CASCADE,
    case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
    notes VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_bookmark_target CHECK (document_id IS NOT NULL OR case_id IS NOT NULL),
    CONSTRAINT uq_user_doc_bookmark UNIQUE (user_id, document_id),
    CONSTRAINT uq_user_case_bookmark UNIQUE (user_id, case_id)
);

CREATE TABLE IF NOT EXISTS search_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    search_type VARCHAR(32) NOT NULL DEFAULT 'text',
    detected_language VARCHAR(16) NOT NULL DEFAULT 'en',
    filters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    results_count INTEGER NOT NULL DEFAULT 0,
    took_ms INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS conversation_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(24) NOT NULL,
    content TEXT NOT NULL,
    language VARCHAR(16) NOT NULL DEFAULT 'en',
    citations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    insufficient_evidence BOOLEAN NOT NULL DEFAULT FALSE,
    used_model VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES legal_documents(id) ON DELETE CASCADE,
    job_type VARCHAR(32) NOT NULL DEFAULT 'ingest',
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    progress_percent INTEGER NOT NULL DEFAULT 0,
    pages_total INTEGER NOT NULL DEFAULT 0,
    pages_processed INTEGER NOT NULL DEFAULT 0,
    ocr_pages_count INTEGER NOT NULL DEFAULT 0,
    avg_ocr_confidence DOUBLE PRECISION,
    error_message VARCHAR(1000),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(120) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(120),
    details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS index_meta (
    id INTEGER PRIMARY KEY,
    embedding_model VARCHAR(200) NOT NULL,
    embedding_dim INTEGER NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS ix_legal_documents_type_year ON legal_documents (document_type, publication_year);
CREATE INDEX IF NOT EXISTS ix_legal_documents_volume_number ON legal_documents (volume_number);
CREATE INDEX IF NOT EXISTS ix_legal_documents_status_verif ON legal_documents (processing_status, verification_status);
CREATE INDEX IF NOT EXISTS ix_document_chunks_doc ON document_chunks (document_id);
CREATE INDEX IF NOT EXISTS ix_document_chunks_search ON document_chunks USING gin (search_vector);
CREATE INDEX IF NOT EXISTS ix_document_chunks_trgm ON document_chunks USING gin (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS ix_document_embeddings_hnsw ON document_embeddings USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS ix_cases_court_level ON cases (court_level, decision_date DESC);
CREATE INDEX IF NOT EXISTS ix_cases_volume_number ON cases (volume_number);
CREATE INDEX IF NOT EXISTS ix_search_history_user_time ON search_history (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_audit_logs_time ON audit_logs (created_at DESC);
