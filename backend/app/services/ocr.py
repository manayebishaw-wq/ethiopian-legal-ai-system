"""Document text extraction and OCR wrapper delegating to ai-engine/ingestion."""

from pathlib import Path

from ai_engine.ingestion.pdf_processor import (
    DocumentValidationError,
    ExtractedPage,
    aggregate_ocr_confidence,
    extract_document_pages,
    render_pdf_page_png,
    validate_file_payload,
)
from app.core.config import get_settings

PageText = ExtractedPage


def extract_pages(path: Path, progress_cb=None) -> tuple[list[ExtractedPage], str | None]:
    settings = get_settings()
    return extract_document_pages(
        path,
        ocr_engine=settings.ocr_engine,
        ocr_languages=settings.ocr_languages,
        progress_cb=progress_cb,
    )


__all__ = [
    "DocumentValidationError",
    "ExtractedPage",
    "PageText",
    "aggregate_ocr_confidence",
    "extract_pages",
    "render_pdf_page_png",
    "validate_file_payload",
]
