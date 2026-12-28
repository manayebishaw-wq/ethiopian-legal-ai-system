"""Article-aware legal text chunking service wrapping ai-engine/ingestion/chunker."""

from ai_engine.ingestion.chunker import LegalChunkDraft, chunk_legal_pages
from ai_engine.ingestion.pdf_processor import ExtractedPage, clean_legal_text

PageText = ExtractedPage
ChunkDraft = LegalChunkDraft
clean_text = clean_legal_text


def chunk_pages(
    pages: list[ExtractedPage],
    *,
    source_title: str = "",
    size: int = 900,
    overlap: int = 150,
) -> list[LegalChunkDraft]:
    return chunk_legal_pages(pages, source_title=source_title, size=size, overlap=overlap)
