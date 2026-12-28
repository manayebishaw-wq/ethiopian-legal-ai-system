"""SQLAlchemy database engine, session factory, extension bootstrap, and index checks."""

import logging

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def init_db() -> None:
    """Create extensions, tables (if not migrated yet), and vector/FTS indexes."""
    from app.models.orm import Base as ModelBase  # noqa: F401

    try:
        with engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
        logger.info("PostgreSQL vector and pg_trgm extensions enabled")
    except Exception as exc:
        logger.warning("Could not enable PostgreSQL extensions: %s", exc)

    ModelBase.metadata.create_all(bind=engine)
    ensure_indexes(engine)


def ensure_indexes(target_engine=None) -> None:
    """Ensure HNSW vector index, GIN FTS index, and pg_trgm index exist."""
    eng = target_engine or engine
    statements = [
        (
            "hnsw_embeddings",
            "CREATE INDEX IF NOT EXISTS ix_document_embeddings_hnsw "
            "ON document_embeddings USING hnsw (embedding vector_cosine_ops)",
        ),
        (
            "gin_tsv_chunks",
            "CREATE INDEX IF NOT EXISTS ix_document_chunks_search ON document_chunks USING gin (search_vector)",
        ),
        (
            "trgm_chunks",
            "CREATE INDEX IF NOT EXISTS ix_document_chunks_trgm ON document_chunks USING gin (content gin_trgm_ops)",
        ),
    ]
    for name, sql in statements:
        try:
            with eng.begin() as conn:
                conn.execute(text(sql))
        except Exception:
            logger.warning("Index %s was not created", name, exc_info=True)
            if name == "hnsw_embeddings":
                try:
                    with eng.begin() as conn:
                        conn.execute(
                            text(
                                "CREATE INDEX IF NOT EXISTS ix_document_embeddings_ivfflat "
                                "ON document_embeddings USING ivfflat (embedding vector_cosine_ops) "
                                "WITH (lists = 50)"
                            )
                        )
                except Exception:
                    logger.warning("IVFFlat embedding index was not created", exc_info=True)
