"""Embedding model compatibility checks and full document re-embedding service."""

import logging
from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.constants import EMBEDDING_DIM
from app.models.orm import DocumentChunk, DocumentEmbedding, IndexMeta
from app.services.embeddings import current_embedding_identity, embed_texts

logger = logging.getLogger(__name__)


class EmbeddingMismatch(RuntimeError):
    pass


def ensure_model_compatible(db: Session) -> None:
    identity = current_embedding_identity()
    row = db.get(IndexMeta, 1)
    emb_count = db.query(DocumentEmbedding.id).count()
    if row is None:
        db.add(IndexMeta(id=1, embedding_model=identity, embedding_dim=EMBEDDING_DIM))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
        return
    if emb_count == 0 and (row.embedding_model != identity or row.embedding_dim != EMBEDDING_DIM):
        row.embedding_model = identity
        row.embedding_dim = EMBEDDING_DIM
        row.updated_at = datetime.now(timezone.utc)
        db.commit()
        return
    if row.embedding_model != identity or row.embedding_dim != EMBEDDING_DIM:
        raise EmbeddingMismatch(
            "The embedding model changed after documents were indexed. "
            "An administrator must run Re-embed all documents before search accepts queries."
        )


def reembed_all(db: Session) -> int:
    chunks = db.query(DocumentChunk).order_by(DocumentChunk.document_id, DocumentChunk.chunk_index).all()
    identity = current_embedding_identity()
    for start in range(0, len(chunks), 16):
        group = chunks[start : start + 16]
        vectors = embed_texts([chunk.content for chunk in group], is_query=False)
        for chunk, vector in zip(group, vectors):
            existing = db.query(DocumentEmbedding).filter(DocumentEmbedding.chunk_id == chunk.id).one_or_none()
            if existing is None:
                db.add(
                    DocumentEmbedding(
                        chunk_id=chunk.id,
                        embedding_model=identity,
                        embedding_dim=EMBEDDING_DIM,
                        embedding=vector,
                    )
                )
            else:
                existing.embedding_model = identity
                existing.embedding_dim = EMBEDDING_DIM
                existing.embedding = vector

    row = db.get(IndexMeta, 1)
    now = datetime.now(timezone.utc)
    if row is None:
        db.add(IndexMeta(id=1, embedding_model=identity, embedding_dim=EMBEDDING_DIM, updated_at=now))
    else:
        row.embedding_model = identity
        row.embedding_dim = EMBEDDING_DIM
        row.updated_at = now
    db.commit()
    logger.info("Re-embedded %s chunks with %s", len(chunks), identity)
    return len(chunks)
