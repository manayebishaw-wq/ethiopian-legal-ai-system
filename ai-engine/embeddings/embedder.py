"""Multilingual embedding provider supporting SentenceTransformers (e.g. multilingual-e5 / BGE-M3), OpenAI, and deterministic local fallback."""

from __future__ import annotations

import hashlib
import logging
import math
import re

import httpx

logger = logging.getLogger(__name__)
_st_model = None


class EmbeddingError(RuntimeError):
    pass


def resolve_embedding_backend(choice: str, openai_api_key: str) -> str:
    mode = (choice or "auto").strip().lower()
    if mode == "openai":
        if not openai_api_key:
            raise EmbeddingError("EMBEDDING_BACKEND=openai requires OPENAI_API_KEY.")
        return "openai"
    if mode in {"sentence_transformers", "bge-m3", "huggingface"}:
        return "sentence_transformers"
    if mode == "local":
        return "local"
    if openai_api_key:
        return "openai"
    return "local"


def embedding_identity(
    choice: str,
    openai_api_key: str,
    openai_model: str,
    st_model: str,
    dim: int,
) -> str:
    backend = resolve_embedding_backend(choice, openai_api_key)
    if backend == "openai":
        return f"openai:{openai_model}:{dim}"
    if backend == "sentence_transformers":
        return f"sentence-transformers:{st_model}:{dim}"
    return f"local-multilingual-ngram-v2:{dim}"


def generate_embeddings(
    texts: list[str],
    *,
    is_query: bool = False,
    choice: str = "auto",
    openai_api_key: str = "",
    openai_model: str = "text-embedding-3-small",
    st_model: str = "intfloat/multilingual-e5-small",
    dim: int = 384,
) -> list[list[float]]:
    if not texts:
        return []
    backend = resolve_embedding_backend(choice, openai_api_key)
    if backend == "openai":
        vectors = _embed_openai(texts, api_key=openai_api_key, model=openai_model, dim=dim)
    elif backend == "sentence_transformers":
        vectors = _embed_sentence_transformers(texts, model_name=st_model, is_query=is_query, target_dim=dim)
    else:
        vectors = [embed_local_multilingual(text, dim=dim) for text in texts]

    for vec in vectors:
        if len(vec) != dim:
            raise EmbeddingError(f"Embedding dimension {len(vec)} does not match database column width {dim}.")
    return vectors


def embed_local_multilingual(text: str, dim: int = 384) -> list[float]:
    """Deterministic multilingual character n-gram + word embedding (no network download required)."""
    vector = [0.0] * dim
    normalized = re.sub(r"\s+", " ", (text or "").casefold()).strip()
    if not normalized:
        return vector

    words = re.findall(r"[\w\u1200-\u137F]+", normalized, flags=re.UNICODE)
    compact = re.sub(r"\s+", "", normalized)
    ngrams = [compact[i : i + 3] for i in range(max(len(compact) - 2, 0))]
    ngrams.extend(compact[i : i + 4] for i in range(max(len(compact) - 3, 0)))

    for feature in words + words + ngrams:  # double-weight whole legal terms & article numbers
        digest = hashlib.sha256(feature.encode("utf-8")).digest()
        bucket = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if digest[4] % 2 == 0 else -1.0
        vector[bucket] += sign

    norm = math.sqrt(sum(v * v for v in vector))
    if norm == 0.0:
        return vector
    return [v / norm for v in vector]


def _embed_openai(texts: list[str], *, api_key: str, model: str, dim: int) -> list[list[float]]:
    resp = httpx.post(
        "https://api.openai.com/v1/embeddings",
        headers={"Authorization": f"Bearer {api_key}"},
        json={"model": model, "input": texts, "dimensions": dim},
        timeout=60,
    )
    resp.raise_for_status()
    data = resp.json()["data"]
    ordered = sorted(data, key=lambda item: item["index"])
    return [item["embedding"] for item in ordered]


def _embed_sentence_transformers(
    texts: list[str],
    *,
    model_name: str,
    is_query: bool,
    target_dim: int,
) -> list[list[float]]:
    global _st_model
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise EmbeddingError(
            "sentence-transformers is not installed. Install backend/requirements-ai.txt."
        ) from exc

    if _st_model is None:
        logger.info("Loading SentenceTransformer model %s", model_name)
        _st_model = SentenceTransformer(model_name)

    if "e5" in model_name.lower():
        prefix = "query: " if is_query else "passage: "
        payload = [prefix + t for t in texts]
    else:
        payload = texts

    encoded = _st_model.encode(payload, normalize_embeddings=True)
    result: list[list[float]] = []
    for row in encoded:
        vec = row.tolist()
        if len(vec) > target_dim:
            vec = vec[:target_dim]
            norm = math.sqrt(sum(x * x for x in vec)) or 1.0
            vec = [x / norm for x in vec]
        elif len(vec) < target_dim:
            vec = vec + [0.0] * (target_dim - len(vec))
        result.append(vec)
    return result
