"""Legal metadata parsing and language detection wrapping ai-engine."""

from ai_engine.ingestion.metadata_extractor import coerce_document_type, extract_legal_metadata
from ai_engine.ingestion.pdf_processor import detect_script_language

parse_metadata = extract_legal_metadata
detect_language = detect_script_language

__all__ = ["coerce_document_type", "detect_language", "parse_metadata"]
