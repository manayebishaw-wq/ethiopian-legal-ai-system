"""Full document ingestion pipeline with PDF validation, OCR, versioning, job tracking, and review gating."""

from __future__ import annotations

import hashlib
import json
import logging
import re
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import UUID

from sqlalchemy import func, text
from sqlalchemy.orm import Session

from ai_engine.ingestion.pdf_processor import (
    DocumentValidationError,
    ExtractedPage,
    aggregate_ocr_confidence,
    validate_file_payload,
)
from app.core.config import get_settings
from app.core.constants import AMENDMENT_STATUSES, EMBEDDING_DIM, REPEAL_STATUSES
from app.models.orm import (
    Category,
    DocumentCategory,
    DocumentChunk,
    DocumentEmbedding,
    DocumentVersion,
    LegalDocument,
    ProcessingJob,
)
from app.services.cache import clear_search_cache
from app.services.chunking import chunk_pages
from app.services.embeddings import current_embedding_identity, embed_texts
from app.services.index_meta import ensure_model_compatible
from app.services.metadata import coerce_document_type, parse_metadata
from app.services.ocr import extract_pages

logger = logging.getLogger(__name__)


def ingest_path(
    db: Session,
    path: Path,
    *,
    original_name: str | None = None,
    created_by: UUID | None = None,
    overrides: dict | None = None,
    force: bool = False,
    publish: bool = False,
) -> LegalDocument:
    data = Path(path).read_bytes()
    return ingest_bytes(
        db,
        data,
        original_name or Path(path).name,
        created_by=created_by,
        overrides=overrides,
        force=force,
        publish=publish,
    )


def ingest_bytes(
    db: Session,
    data: bytes,
    original_name: str,
    *,
    created_by: UUID | None = None,
    overrides: dict | None = None,
    force: bool = False,
    publish: bool = False,
) -> LegalDocument:
    if not data:
        raise ValueError("The uploaded file is empty.")
    safe_name = _sanitize_filename(original_name)
    cleaned = _overrides(overrides)
    dest, digest = _store_bytes(data, safe_name)

    # Validate file signature, non-corruption, and non-encryption before creating DB index entries
    try:
        validate_file_payload(dest, data)
    except DocumentValidationError as exc:
        if dest.exists():
            dest.unlink(missing_ok=True)
        raise ValueError(str(exc)) from exc

    existing = db.query(LegalDocument).filter(LegalDocument.document_checksum == digest).one_or_none()
    if existing and existing.processing_status in {"published", "indexed", "needs_review"} and not force:
        if not Path(existing.original_file_path).exists():
            existing.original_file_path = str(dest)
            db.commit()
        return existing

    if existing:
        document = existing
        db.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete()
        document.original_file_path = str(dest)
        document.source_filename = safe_name
        document.processing_status = "uploaded"
        document.error_message = None
        document.updated_at = datetime.now(timezone.utc)
        replace_metadata = False
    else:
        document = LegalDocument(
            title=(cleaned.get("title") or Path(safe_name).stem or "Untitled document")[:500],
            proclamation_number=cleaned.get("proclamation_number"),
            publication_year=cleaned.get("publication_year"),
            volume_number=cleaned.get("volume_number"),
            gazette_issue=cleaned.get("gazette_issue"),
            institution=cleaned.get("institution"),
            document_type=cleaned.get("document_type") or "other",
            language=cleaned.get("language") or "en",
            publication_date=cleaned.get("publication_date"),
            effective_date=cleaned.get("effective_date"),
            effective_date_rule=cleaned.get("effective_date_rule"),
            amendment_status=cleaned.get("amendment_status") or "original",
            repeal_status=cleaned.get("repeal_status") or "in_force",
            source_url=cleaned.get("source_url"),
            verification_status="verified" if (publish and cleaned.get("is_demo")) else "unverified",
            processing_status="uploaded",
            source_filename=safe_name,
            original_file_path=str(dest),
            document_checksum=digest,
            is_demo=bool(cleaned.get("is_demo", False)),
            organization_id=cleaned.get("organization_id"),
            visibility=cleaned.get("visibility") or "public",
            summary=cleaned.get("summary"),
            created_by=created_by,
        )
        db.add(document)
        replace_metadata = True

    db.commit()
    db.refresh(document)

    _attach_categories(db, document, cleaned.get("category_ids") or [])
    version = _create_version(db, document, created_by=created_by, summary="Initial upload" if not existing else "Re-ingested file")
    job = ProcessingJob(
        document_id=document.id,
        job_type="ingest",
        status="uploaded",
        progress_percent=10,
        started_at=datetime.now(timezone.utc),
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    _populate_document(
        db,
        document,
        job,
        version,
        dest,
        cleaned,
        replace_metadata=replace_metadata,
        publish=publish,
        actor_id=created_by,
    )
    return document


def reprocess_document(db: Session, document: LegalDocument, *, actor_id: UUID | None = None, publish: bool = False) -> LegalDocument:
    path = Path(document.original_file_path)
    if not path.exists():
        raise ValueError("The original file is missing from storage.")
    db.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete()
    document.processing_status = "processing"
    document.error_message = None
    document.updated_at = datetime.now(timezone.utc)
    latest_version = document.versions[0] if document.versions else _create_version(
        db, document, created_by=actor_id, summary="Reprocess baseline"
    )
    job = ProcessingJob(
        document_id=document.id,
        job_type="reprocess",
        status="processing",
        progress_percent=10,
        started_at=datetime.now(timezone.utc),
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    _populate_document(
        db,
        document,
        job,
        latest_version,
        path,
        {},
        replace_metadata=False,
        publish=publish,
        actor_id=actor_id,
    )
    return document


def _populate_document(
    db: Session,
    document: LegalDocument,
    job: ProcessingJob,
    version: DocumentVersion,
    path: Path,
    overrides: dict,
    *,
    replace_metadata: bool,
    publish: bool,
    actor_id: UUID | None,
) -> None:
    settings = get_settings()
    document_id = document.id
    job_id = job.id
    try:
        ensure_model_compatible(db)
        document.processing_status = "processing"
        job.status = "processing"
        job.progress_percent = 20
        db.commit()

        def on_progress(done_pages: int, total_pages: int, ocr_pages: int) -> None:
            job.pages_total = total_pages
            job.pages_processed = done_pages
            job.ocr_pages_count = ocr_pages
            job.progress_percent = 20 + int(40 * (done_pages / max(total_pages, 1)))

        pages, notice = extract_pages(path, progress_cb=on_progress)
        full_text = "\n\n".join(p.text for p in pages if p.text.strip())
        if not full_text.strip():
            raise ValueError("No readable text could be extracted from this file.")

        avg_conf, method_summary = aggregate_ocr_confidence(pages)
        document.processing_status = "ocr_completed"
        document.ocr_confidence = avg_conf
        document.extraction_method = method_summary
        job.status = "ocr_completed"
        job.pages_total = len(pages)
        job.pages_processed = len(pages)
        job.ocr_pages_count = sum(1 for p in pages if p.used_ocr)
        job.avg_ocr_confidence = avg_conf
        job.progress_percent = 65
        db.commit()

        if replace_metadata:
            meta = parse_metadata(full_text, document.source_filename)
            for key, value in overrides.items():
                if value is not None and value != "" and key != "category_ids":
                    meta[key] = value
            document.title = str(meta["title"])[:500]
            document.proclamation_number = meta.get("proclamation_number")
            document.publication_year = meta.get("publication_year") or meta.get("year")
            document.volume_number = meta.get("volume_number")
            document.gazette_issue = meta.get("gazette_issue")
            document.effective_date_rule = meta.get("effective_date_rule")
            document.institution = meta.get("institution")
            document.document_type = meta.get("document_type") or "other"
            document.language = meta.get("language") or "en"
            if overrides.get("summary"):
                document.summary = str(overrides["summary"])[:4000]

        if "is_demo" in overrides:
            document.is_demo = bool(overrides["is_demo"])

        document.notice = notice
        document.page_count = max(page.page_number for page in pages)

        # Persist processed page JSON for fast page-level reading
        processed_path = _save_processed_pages(document.id, pages)
        document.processed_file_path = str(processed_path)

        drafts = chunk_pages(pages, source_title=document.title)
        if not drafts:
            raise ValueError("Text was extracted but no searchable legal passage was long enough to index.")

        identity = current_embedding_identity()
        vectors: list[list[float]] = []
        contents = [draft.content for draft in drafts]
        for start in range(0, len(contents), 16):
            vectors.extend(embed_texts(contents[start : start + 16], is_query=False))

        for draft, vector in zip(drafts, vectors):
            chunk = DocumentChunk(
                document_id=document.id,
                version_id=version.id,
                chunk_index=draft.chunk_index,
                content=draft.content,
                page_number=draft.page_number,
                article_number=draft.article_number,
                section_title=draft.section_title,
                language=draft.language,
                ocr_confidence=draft.ocr_confidence,
                extraction_method=draft.extraction_method,
                source_reference=draft.source_reference,
            )
            db.add(chunk)
            db.flush()
            db.add(
                DocumentEmbedding(
                    chunk_id=chunk.id,
                    embedding_model=identity,
                    embedding_dim=EMBEDDING_DIM,
                    embedding=vector,
                )
            )

        db.execute(
            text(
                "UPDATE document_chunks SET search_vector = to_tsvector('simple', coalesce(content, '')) "
                "WHERE document_id = :id"
            ),
            {"id": document.id},
        )

        # Enforce verification/confidence gate: NEVER publish automatically if OCR confidence is low or errors occurred
        low_ocr = avg_conf is not None and avg_conf < settings.ocr_low_confidence_threshold
        has_ocr_warning = bool(notice and "failed OCR" in notice)
        now = datetime.now(timezone.utc)

        if publish and not low_ocr and not has_ocr_warning:
            document.processing_status = "published"
            document.verification_status = "verified"
            document.verified_by = actor_id
            document.verified_at = now
            document.published_at = now
        elif low_ocr or has_ocr_warning:
            document.processing_status = "needs_review"
            document.verification_status = "unverified"
            if not document.notice:
                document.notice = (
                    f"Low OCR confidence ({avg_conf:.2f}) detected; administrative review required before publishing."
                    if avg_conf is not None
                    else "Administrative review required before publishing."
                )
        else:
            document.processing_status = "needs_review"

        document.error_message = None
        document.updated_at = now

        job.status = document.processing_status
        job.progress_percent = 100
        job.completed_at = now
        db.commit()
        db.refresh(document)
        clear_search_cache()
        logger.info("Indexed %s (%s chunks, status=%s)", document.title, len(drafts), document.processing_status)
    except Exception as exc:
        db.rollback()
        now = datetime.now(timezone.utc)
        failed_doc = db.get(LegalDocument, document_id)
        if failed_doc is not None:
            failed_doc.processing_status = "failed"
            failed_doc.error_message = str(exc)[:1000]
            failed_doc.updated_at = now
        failed_job = db.get(ProcessingJob, job_id)
        if failed_job is not None:
            failed_job.status = "failed"
            failed_job.error_message = str(exc)[:1000]
            failed_job.completed_at = now
        db.commit()
        raise


def load_processed_page_text(document: LegalDocument, page_number: int) -> str | None:
    """Load extracted text for a specific page from processed JSON or chunks."""
    if document.processed_file_path:
        proc_path = Path(document.processed_file_path)
        if proc_path.exists():
            try:
                payload = json.loads(proc_path.read_text(encoding="utf-8"))
                for page in payload.get("pages", []):
                    if page.get("page_number") == page_number:
                        return page.get("text")
            except Exception:
                logger.warning("Failed reading processed page JSON %s", proc_path, exc_info=True)
    chunks = (
        [c.content for c in document.chunks if c.page_number == page_number]
        if document.chunks
        else []
    )
    return "\n\n".join(chunks) if chunks else None


def _save_processed_pages(document_id: UUID, pages: list[ExtractedPage]) -> Path:
    settings = get_settings()
    out_dir = settings.processed_docs_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{document_id}.json"
    payload = {
        "document_id": str(document_id),
        "pages": [
            {
                "page_number": p.page_number,
                "language": p.language,
                "ocr_confidence": p.ocr_confidence,
                "extraction_method": p.extraction_method,
                "text": p.text,
            }
            for p in pages
        ],
    }
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return out_path


def _create_version(db: Session, document: LegalDocument, *, created_by: UUID | None, summary: str) -> DocumentVersion:
    max_ver = (
        db.query(func.max(DocumentVersion.version_number))
        .filter(DocumentVersion.document_id == document.id)
        .scalar()
        or 0
    )
    version = DocumentVersion(
        document_id=document.id,
        version_number=max_ver + 1,
        document_checksum=document.document_checksum,
        original_file_path=document.original_file_path,
        change_summary=summary[:500],
        created_by=created_by,
    )
    db.add(version)
    db.flush()
    return version


def _attach_categories(db: Session, document: LegalDocument, category_ids: list[UUID]) -> None:
    if not category_ids:
        return
    valid_ids = {
        row[0] for row in db.query(Category.id).filter(Category.id.in_(category_ids)).all()
    }
    for cid in valid_ids:
        exists = (
            db.query(DocumentCategory)
            .filter(DocumentCategory.document_id == document.id, DocumentCategory.category_id == cid)
            .one_or_none()
        )
        if not exists:
            db.add(DocumentCategory(document_id=document.id, category_id=cid))


def _store_bytes(data: bytes, safe_name: str) -> tuple[Path, str]:
    settings = get_settings()
    target_dir = settings.original_docs_dir
    target_dir.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(data).hexdigest()
    dest = target_dir / f"{digest[:16]}_{safe_name}"
    if not dest.exists():
        dest.write_bytes(data)
    return dest, digest


def _sanitize_filename(name: str) -> str:
    base = Path(name or "document").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned[:160] or "document.pdf"


def _overrides(overrides: dict | None) -> dict:
    if not overrides:
        return {}
    allowed = {
        "title",
        "proclamation_number",
        "year",
        "publication_year",
        "volume_number",
        "gazette_issue",
        "institution",
        "document_type",
        "language",
        "publication_date",
        "effective_date",
        "effective_date_rule",
        "amendment_status",
        "repeal_status",
        "source_url",
        "is_demo",
        "organization_id",
        "visibility",
        "summary",
        "category_ids",
    }
    cleaned = {key: value for key, value in overrides.items() if key in allowed and value is not None}
    if "year" in cleaned and "publication_year" not in cleaned:
        cleaned["publication_year"] = cleaned["year"]
    if "title" in cleaned:
        cleaned["title"] = str(cleaned["title"]).strip()[:500]
    if "proclamation_number" in cleaned:
        cleaned["proclamation_number"] = str(cleaned["proclamation_number"]).strip()[:120] or None
    if "institution" in cleaned:
        cleaned["institution"] = str(cleaned["institution"]).strip()[:300] or None
    if "language" in cleaned:
        lang = str(cleaned["language"]).strip().lower()[:16]
        if lang and lang not in {"en", "am", "mul"}:
            raise ValueError("language must be en, am, or mul.")
        cleaned["language"] = lang or None
    if "document_type" in cleaned and cleaned["document_type"] != "":
        cleaned["document_type"] = coerce_document_type(str(cleaned["document_type"]))
    if "amendment_status" in cleaned and cleaned["amendment_status"]:
        val = str(cleaned["amendment_status"]).strip().lower()
        if val not in AMENDMENT_STATUSES:
            raise ValueError(f"amendment_status must be one of: {', '.join(AMENDMENT_STATUSES)}")
        cleaned["amendment_status"] = val
    if "repeal_status" in cleaned and cleaned["repeal_status"]:
        val = str(cleaned["repeal_status"]).strip().lower()
        if val not in REPEAL_STATUSES:
            raise ValueError(f"repeal_status must be one of: {', '.join(REPEAL_STATUSES)}")
        cleaned["repeal_status"] = val
    for date_key in ("publication_date", "effective_date"):
        if date_key in cleaned and isinstance(cleaned[date_key], str) and cleaned[date_key].strip():
            cleaned[date_key] = date.fromisoformat(cleaned[date_key].strip())
        elif date_key in cleaned and cleaned[date_key] == "":
            cleaned[date_key] = None
    return cleaned
