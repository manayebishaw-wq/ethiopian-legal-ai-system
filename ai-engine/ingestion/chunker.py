"""Article-aware legal text chunker preserving page numbers, articles, sections, and OCR provenance."""

from __future__ import annotations

import re
from dataclasses import dataclass

from ai_engine.ingestion.pdf_processor import ExtractedPage


@dataclass
class LegalChunkDraft:
    chunk_index: int
    content: str
    page_number: int
    article_number: str | None
    section_title: str | None
    language: str
    ocr_confidence: float | None
    extraction_method: str
    source_reference: str


_ARTICLE_RE = re.compile(
    r"^\s*((?:Article|Art\.)\s+\d+[A-Za-z0-9\-/]*|አንቀጽ\s+[\d፩-፼\S]+)",
    re.IGNORECASE,
)

_SECTION_RE = re.compile(
    r"^\s*((?:PART|CHAPTER|SECTION|SUB-SECTION|TITLE)\s+[A-Z0-9IVX]+[^\n]*|(?:ክፍል|ምዕራፍ|ንዑስ\s+ክፍል)\s+[^\n]+)",
    re.IGNORECASE,
)


def chunk_legal_pages(
    pages: list[ExtractedPage],
    *,
    source_title: str = "",
    size: int = 900,
    overlap: int = 150,
) -> list[LegalChunkDraft]:
    """Split extracted legal pages into article-aware chunks with full source provenance."""
    chunks: list[LegalChunkDraft] = []
    buffer: list[str] = []
    buffer_length = 0
    start_page = pages[0].page_number if pages else 1
    current_article: str | None = None
    current_section: str | None = None
    current_lang = pages[0].language if pages else "en"
    current_conf = pages[0].ocr_confidence if pages else None
    current_method = pages[0].extraction_method if pages else "pymupdf"

    def flush(keep_overlap: bool) -> None:
        nonlocal buffer, buffer_length
        content = "\n\n".join(part for part in buffer if part).strip()
        if len(content) >= 20:
            ref_parts = [p for p in (source_title or None, current_article, f"p. {start_page}") if p]
            chunks.append(
                LegalChunkDraft(
                    chunk_index=len(chunks),
                    content=content,
                    page_number=start_page,
                    article_number=current_article,
                    section_title=current_section,
                    language=current_lang,
                    ocr_confidence=current_conf,
                    extraction_method=current_method,
                    source_reference=", ".join(ref_parts)[:500],
                )
            )
        if keep_overlap and content:
            tail = content[-overlap:].strip()
            buffer = [tail] if tail else []
            buffer_length = len(tail)
        else:
            buffer = []
            buffer_length = 0

    for page in pages:
        blocks = [b.strip() for b in re.split(r"\n\s*\n", page.text) if b.strip()]
        if not blocks and page.text.strip():
            blocks = [page.text.strip()]

        for block in blocks:
            sec_heading = _extract_section_heading(block)
            if sec_heading:
                if buffer:
                    flush(keep_overlap=False)
                current_section = sec_heading[:300]

            art_heading = _extract_article_heading(block)
            if art_heading and art_heading != current_article and buffer:
                flush(keep_overlap=False)
            if art_heading:
                current_article = art_heading[:120]

            for part in _split_long_block(block, size):
                if buffer and buffer_length + len(part) + 2 > size:
                    flush(keep_overlap=True)
                    start_page = page.page_number
                    current_lang = page.language
                    current_conf = page.ocr_confidence
                    current_method = page.extraction_method
                elif not buffer:
                    start_page = page.page_number
                    current_lang = page.language
                    current_conf = page.ocr_confidence
                    current_method = page.extraction_method
                buffer.append(part)
                buffer_length += len(part) + 2

    if buffer:
        flush(keep_overlap=False)

    for idx, chunk in enumerate(chunks):
        chunk.chunk_index = idx
    return chunks


def _extract_article_heading(block: str) -> str | None:
    first_line = block.splitlines()[0].strip()
    match = _ARTICLE_RE.match(first_line)
    if not match:
        return None
    return re.sub(r"\s+", " ", match.group(1)).strip()


def _extract_section_heading(block: str) -> str | None:
    first_line = block.splitlines()[0].strip()
    match = _SECTION_RE.match(first_line)
    if not match:
        return None
    return re.sub(r"\s+", " ", match.group(1)).strip()


def _split_long_block(block: str, size: int) -> list[str]:
    if len(block) <= size:
        return [block]
    parts: list[str] = []
    start = 0
    while start < len(block):
        end = min(len(block), start + size)
        piece = block[start:end].strip()
        if piece:
            parts.append(piece)
        if end == len(block):
            break
        start = max(end - 80, start + 1)
    return parts
