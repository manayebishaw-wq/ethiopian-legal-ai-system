"""Embedding service backed by ai-engine/embeddings."""

from ai_engine.embeddings.embedder import (
    EmbeddingError,
    embed_local_multilingual,
    embedding_identity,
    generate_embeddings,
    resolve_embedding_backend,
)
from app.core.config import get_settings
from app.core.constants import EMBEDDING_DIM


def resolved_backend() -> str:
    settings = get_settings()
    return resolve_embedding_backend(settings.embedding_backend, settings.openai_api_key)


def current_embedding_identity() -> str:
    settings = get_settings()
    return embedding_identity(
        settings.embedding_backend,
        settings.openai_api_key,
        settings.openai_embedding_model,
        settings.st_model,
        EMBEDDING_DIM,
    )


def embed_query(text: str) -> list[float]:
    return embed_texts([text], is_query=True)[0]


def embed_texts(texts: list[str], *, is_query: bool = False) -> list[list[float]]:
    settings = get_settings()
    return generate_embeddings(
        texts,
        is_query=is_query,
        choice=settings.embedding_backend,
        openai_api_key=settings.openai_api_key,
        openai_model=settings.openai_embedding_model,
        st_model=settings.st_model,
        dim=EMBEDDING_DIM,
    )


def _embed_local(text: str) -> list[float]:
    return embed_local_multilingual(text, dim=EMBEDDING_DIM)


def to_vector_literal(values: list[float]) -> str:
    return "[" + ",".join(f"{value:.7f}" for value in values) + "]"


__all__ = [
    "EmbeddingError",
    "_embed_local",
    "current_embedding_identity",
    "embed_query",
    "embed_texts",
    "resolved_backend",
    "to_vector_literal",
]
