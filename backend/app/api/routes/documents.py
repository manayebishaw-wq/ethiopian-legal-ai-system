"""Legal document upload, listing, page-level reading, editing, deletion, and re-indexing endpoints."""

from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, Response
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ai_engine.rag.assistant import GroundedPassage, generate_grounded_rag_answer
from app.api.deps import client_ip, get_current_user, get_db, get_optional_user, require_admin
from app.core.config import get_settings
from app.core.constants import ROLE_HIERARCHY
from app.core.legal_catalogue import extract_volume_number_token
from app.models.orm import Category, DocumentCategory, LegalDocument, OrganizationMember, User
from app.models.schemas import (
    DocumentAnalysisOut,
    DocumentDetail,
    DocumentOut,
    DocumentPage,
    DocumentUpdate,
    DocumentVersionOut,
    PageViewResponse,
    ReindexResponse,
)
from app.services.audit import record_audit_log
from app.services.cache import clear_search_cache
from app.services.embeddings import current_embedding_identity
from app.services.index_meta import EmbeddingMismatch, reembed_all
from app.services.ingestion import ingest_bytes, load_processed_page_text, reprocess_document
from app.services.ocr import render_pdf_page_png
from app.services.serializers import serialize_chunk, serialize_document, serialize_job
from app.services.subscriptions import check_and_consume_feature, get_entitlement_context

router = APIRouter()


@router.get("", response_model=DocumentPage)
def list_documents(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    limit: int = Query(default=0, ge=0, le=50),
    offset: int = Query(default=0, ge=0),
    document_type: str | None = None,
    category: str | None = None,
    language: str | None = None,
    institution: str | None = None,
    volume: str | None = None,
    verification_status: str | None = None,
    year_from: int | None = Query(default=None, ge=1900, le=2100),
    year_to: int | None = Query(default=None, ge=1900, le=2100),
    sort: str = Query(default="newest", pattern=r"^(newest|oldest|popular|title)$"),
    q: str | None = Query(default=None, max_length=200),
    scope: str = Query(default="public", pattern=r"^(public|private|all)$"),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> DocumentPage:
    query = db.query(LegalDocument).filter(
        LegalDocument.is_archived.is_(False),
        LegalDocument.processing_status.in_(("published", "ready")),
    )
    if scope in ("private", "all") and user is not None:
        ctx = get_entitlement_context(db, user)
        org_id = ctx.organization.id if ctx.organization else None
        if scope == "private":
            if org_id is None or not ctx.has_feature("private_collections"):
                return DocumentPage(items=[], total=0, page=1, page_size=page_size, pages=1)
            query = query.filter(LegalDocument.organization_id == org_id, LegalDocument.visibility == "organization")
        elif org_id is not None:
            query = query.filter(or_(LegalDocument.visibility == "public", LegalDocument.organization_id == org_id))
        else:
            query = query.filter(LegalDocument.visibility == "public")
    else:
        query = query.filter(LegalDocument.visibility == "public")
    if document_type:
        query = query.filter(LegalDocument.document_type == document_type)
    if category:
        query = query.join(DocumentCategory, DocumentCategory.document_id == LegalDocument.id).join(
            Category, Category.id == DocumentCategory.category_id
        ).filter(or_(Category.slug == category, Category.id.cast(str) == category) if False else Category.slug == category)
        try:
            cat_uuid = UUID(category)
            query = db.query(LegalDocument).filter(
                LegalDocument.is_archived.is_(False),
                LegalDocument.processing_status.in_(("published", "ready")),
            ).join(DocumentCategory, DocumentCategory.document_id == LegalDocument.id).filter(
                DocumentCategory.category_id == cat_uuid
            )
            if document_type:
                query = query.filter(LegalDocument.document_type == document_type)
        except ValueError:
            pass
    if language:
        query = query.filter(LegalDocument.language == language)
    if institution:
        query = query.filter(LegalDocument.institution == institution)
    if volume:
        vol_clean = " ".join(volume.split()).strip()[:64]
        vol_num = extract_volume_number_token(vol_clean)
        vol_filters = [
            LegalDocument.volume_number.ilike(f"%{vol_clean}%"),
            LegalDocument.gazette_issue.ilike(f"%{vol_clean}%"),
        ]
        if vol_num:
            vol_filters.append(LegalDocument.volume_number.ilike(f"%{vol_num}%"))
        query = query.filter(or_(*vol_filters))
    if verification_status:
        query = query.filter(LegalDocument.verification_status == verification_status)
    if year_from is not None:
        query = query.filter(LegalDocument.publication_year >= year_from)
    if year_to is not None:
        query = query.filter(LegalDocument.publication_year <= year_to)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                LegalDocument.title.ilike(term),
                LegalDocument.proclamation_number.ilike(term),
                LegalDocument.volume_number.ilike(term),
                LegalDocument.gazette_issue.ilike(term),
                LegalDocument.institution.ilike(term),
                LegalDocument.summary.ilike(term),
            )
        )

    total: int = query.count()
    if limit > 0:
        eff_limit = min(limit, 50)
        eff_offset = max(offset, 0)
        eff_page = eff_offset // eff_limit + 1
        eff_page_size = eff_limit
    else:
        eff_page_size = page_size
        eff_offset = (page - 1) * eff_page_size
        eff_page = page

    if sort == "oldest":
        query = query.order_by(LegalDocument.publication_year.asc().nullslast(), LegalDocument.created_at.asc())
    elif sort == "popular":
        query = query.order_by(LegalDocument.access_count.desc(), LegalDocument.created_at.desc())
    elif sort == "title":
        query = query.order_by(LegalDocument.title.asc())
    else:
        query = query.order_by(LegalDocument.created_at.desc())

    items = query.offset(eff_offset).limit(eff_page_size).all()
    pages = max(1, (total + eff_page_size - 1) // eff_page_size)
    return DocumentPage(
        items=[serialize_document(doc) for doc in items],
        total=total,
        page=eff_page,
        page_size=eff_page_size,
        pages=pages,
    )


async def _handle_upload(
    request: Request,
    file: UploadFile,
    title: str | None,
    proclamation_number: str | None,
    year: int | None,
    volume_number: str | None,
    gazette_issue: str | None,
    institution: str | None,
    document_type: str | None,
    language: str | None,
    publication_date: str | None,
    effective_date: str | None,
    effective_date_rule: str | None,
    amendment_status: str | None,
    repeal_status: str | None,
    source_url: str | None,
    summary: str | None,
    category_ids: str | None,
    publish: bool,
    actor: User,
    db: Session,
    organization_id: UUID | None = None,
    visibility: str = "public",
) -> DocumentDetail:
    settings = get_settings()
    payload = await file.read()
    if not payload:
        raise HTTPException(status_code=422, detail="The uploaded file is empty.")
    if len(payload) > settings.max_upload_bytes:
        limit_mb = settings.max_upload_bytes // (1024 * 1024)
        raise HTTPException(status_code=413, detail=f"File exceeds the {limit_mb} MB upload limit.")

    parsed_cats: list[UUID] = []
    if category_ids:
        for raw in category_ids.split(","):
            raw = raw.strip()
            if not raw:
                continue
            try:
                parsed_cats.append(UUID(raw))
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=f"Invalid category UUID: {raw}") from exc

    overrides = {
        "title": title,
        "proclamation_number": proclamation_number,
        "publication_year": year,
        "volume_number": volume_number,
        "gazette_issue": gazette_issue,
        "institution": institution,
        "document_type": document_type,
        "language": language,
        "publication_date": publication_date,
        "effective_date": effective_date,
        "effective_date_rule": effective_date_rule,
        "amendment_status": amendment_status,
        "repeal_status": repeal_status,
        "source_url": source_url,
        "summary": summary,
        "category_ids": parsed_cats,
        "organization_id": organization_id,
        "visibility": visibility,
        "is_demo": False,
    }
    try:
        document = ingest_bytes(
            db,
            payload,
            file.filename or "document.pdf",
            created_by=actor.id,
            overrides=overrides,
            publish=publish,
        )
    except EmbeddingMismatch as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor_user_id=actor.id,
        action="document.upload",
        resource_type="legal_document",
        resource_id=document.id,
        details={
            "title": document.title,
            "status": document.processing_status,
            "publish_requested": publish,
            "visibility": visibility,
        },
        ip_address=client_ip(request),
        commit=True,
    )
    return _detail(db, document)


@router.post("/upload", response_model=DocumentDetail)
async def upload_document_canonical(
    request: Request,
    file: UploadFile = File(...),
    title: str | None = Form(None),
    proclamation_number: str | None = Form(None),
    year: int | None = Form(None),
    volume_number: str | None = Form(None),
    gazette_issue: str | None = Form(None),
    institution: str | None = Form(None),
    document_type: str | None = Form(None),
    language: str | None = Form(None),
    publication_date: str | None = Form(None),
    effective_date: str | None = Form(None),
    effective_date_rule: str | None = Form(None),
    amendment_status: str | None = Form(None),
    repeal_status: str | None = Form(None),
    source_url: str | None = Form(None),
    summary: str | None = Form(None),
    category_ids: str | None = Form(None),
    publish: bool = Form(False),
    visibility: str = Form("public"),
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    is_admin = ROLE_HIERARCHY.get(actor.role, 0) >= ROLE_HIERARCHY["admin"]
    org_id: UUID | None = None
    vis = "organization" if visibility == "organization" else "public"
    if vis == "organization":
        ctx = get_entitlement_context(db, actor)
        if not is_admin and (not ctx.has_feature("private_collections") or ctx.organization is None):
            raise HTTPException(
                status_code=402 if ctx.organization else 403,
                detail="Uploading private documents requires an active Enterprise organization workspace.",
            )
        org_id = ctx.organization.id if ctx.organization else None
    elif not is_admin:
        raise HTTPException(status_code=403, detail="Administrator access is required to upload public legislation.")

    return await _handle_upload(
        request, file, title, proclamation_number, year, volume_number, gazette_issue, institution,
        document_type, language, publication_date, effective_date, effective_date_rule,
        amendment_status, repeal_status, source_url, summary, category_ids, publish, actor, db,
        organization_id=org_id, visibility=vis,
    )


@router.post("", response_model=DocumentDetail)
async def upload_document_legacy(
    request: Request,
    file: UploadFile = File(...),
    title: str | None = Form(None),
    proclamation_number: str | None = Form(None),
    year: int | None = Form(None),
    volume_number: str | None = Form(None),
    institution: str | None = Form(None),
    document_type: str | None = Form(None),
    language: str | None = Form(None),
    publish: bool = Form(False),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    return await _handle_upload(
        request, file, title, proclamation_number, year, volume_number, None, institution,
        document_type, language, None, None, None, None, None, None, None, None, publish, admin, db,
    )


@router.post("/reindex", response_model=ReindexResponse)
def reindex(request: Request, admin: User = Depends(require_admin), db: Session = Depends(get_db)) -> ReindexResponse:
    count = reembed_all(db)
    clear_search_cache()
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="documents.reindex",
        resource_type="index",
        details={"chunks": count, "embedding_model": current_embedding_identity()},
        ip_address=client_ip(request),
        commit=True,
    )
    return ReindexResponse(chunks=count, embedding_model=current_embedding_identity())


@router.get("/{document_id}/file")
def download_document(
    document_id: UUID,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    document = _get_accessible(db, document_id, user)
    path = Path(document.original_file_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="The original file is missing from storage.")
    media = {
        ".pdf": "application/pdf",
        ".txt": "text/plain; charset=utf-8",
        ".md": "text/plain; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".tif": "image/tiff",
        ".tiff": "image/tiff",
    }.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(path, media_type=media, filename=document.source_filename)


@router.get("/{document_id}/pages/{page}", response_model=PageViewResponse)
def get_document_page(
    document_id: UUID,
    page: int,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> PageViewResponse:
    document = _get_accessible(db, document_id, user)
    total = max(document.page_count, 1)
    if page < 1 or page > total:
        raise HTTPException(status_code=404, detail=f"Page {page} is out of range (1..{total}).")
    page_text = load_processed_page_text(document, page) or ""
    page_chunks = [serialize_chunk(c) for c in document.chunks if c.page_number == page]
    is_pdf = Path(document.original_file_path).suffix.lower() == ".pdf" and Path(document.original_file_path).exists()
    return PageViewResponse(
        document_id=document.id,
        page_number=page,
        page_count=total,
        text=page_text,
        chunks=page_chunks,
        image_available=is_pdf,
    )


@router.get("/{document_id}/pages/{page}/image")
def get_document_page_image(
    document_id: UUID,
    page: int,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> Response:
    document = _get_accessible(db, document_id, user)
    path = Path(document.original_file_path)
    if path.suffix.lower() != ".pdf" or not path.exists():
        raise HTTPException(status_code=404, detail="Rendered page images are only available for PDF files.")
    try:
        png_bytes = render_pdf_page_png(path, page, dpi=150)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return Response(content=png_bytes, media_type="image/png")


@router.post("/{document_id}/reprocess", response_model=DocumentDetail)
def reprocess(
    document_id: UUID,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    document = _get(db, document_id)
    try:
        document = reprocess_document(db, document, actor_id=admin.id)
    except EmbeddingMismatch as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="document.reprocess",
        resource_type="legal_document",
        resource_id=document.id,
        ip_address=client_ip(request),
        commit=True,
    )
    return _detail(db, document)


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(
    document_id: UUID,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    document = _get_accessible(db, document_id, user)
    document.access_count = (document.access_count or 0) + 1
    db.commit()
    db.refresh(document)
    return _detail(db, document)


@router.patch("/{document_id}", response_model=DocumentDetail)
def update_document(
    document_id: UUID,
    body: DocumentUpdate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> DocumentDetail:
    document = _get(db, document_id)
    data = body.model_dump(exclude_unset=True)
    cat_ids = data.pop("category_ids", None)
    for field, val in data.items():
        setattr(document, field, val)
    if cat_ids is not None:
        db.query(DocumentCategory).filter(DocumentCategory.document_id == document.id).delete()
        valid_ids = {r[0] for r in db.query(Category.id).filter(Category.id.in_(cat_ids)).all()}
        for cid in valid_ids:
            db.add(DocumentCategory(document_id=document.id, category_id=cid))
    document.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="document.update",
        resource_type="legal_document",
        resource_id=document.id,
        details={"fields": list(data.keys())},
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(document)
    clear_search_cache()
    return _detail(db, document)


@router.delete("/{document_id}", status_code=204)
def delete_document(
    document_id: UUID,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    document = _get(db, document_id)
    orig_path = Path(document.original_file_path)
    proc_path = Path(document.processed_file_path) if document.processed_file_path else None
    title = document.title
    db.delete(document)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="document.delete",
        resource_type="legal_document",
        resource_id=document_id,
        details={"title": title},
        ip_address=client_ip(request),
    )
    db.commit()
    if orig_path.exists() and orig_path.is_file():
        orig_path.unlink(missing_ok=True)
    if proc_path and proc_path.exists() and proc_path.is_file():
        proc_path.unlink(missing_ok=True)
    clear_search_cache()
    return Response(status_code=204)


def _get(db: Session, document_id: UUID) -> LegalDocument:
    doc = db.get(LegalDocument, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    return doc


def _get_accessible(db: Session, document_id: UUID, user: User | None) -> LegalDocument:
    doc = _get(db, document_id)
    is_admin = user is not None and ROLE_HIERARCHY.get(user.role, 0) >= ROLE_HIERARCHY["admin"]
    if doc.visibility == "organization" and not is_admin:
        if user is None or doc.organization_id is None:
            raise HTTPException(status_code=403, detail="This document belongs to a private institutional collection.")
        member = (
            db.query(OrganizationMember)
            .filter(
                OrganizationMember.organization_id == doc.organization_id,
                OrganizationMember.user_id == user.id,
                OrganizationMember.status == "active",
            )
            .one_or_none()
        )
        if member is None:
            raise HTTPException(status_code=403, detail="This document belongs to a private institutional collection.")
        if doc.is_archived or doc.processing_status not in {"published", "ready", "needs_review"}:
            raise HTTPException(status_code=404, detail="Document is unavailable.")
        return doc
    if not is_admin and (doc.is_archived or doc.processing_status not in {"published", "ready"}):
        raise HTTPException(status_code=404, detail="Document is not published or unavailable.")
    return doc


@router.post("/{document_id}/analyze", response_model=DocumentAnalysisOut)
def analyze_document(
    document_id: UUID,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> DocumentAnalysisOut:
    """Structured AI legal analysis for a document (unlocked by Premium or higher)."""
    check_and_consume_feature(
        db,
        user,
        "document_analysis",
        client_key=client_ip(request),
        metadata={"document_id": str(document_id)},
    )
    doc = _get_accessible(db, document_id, user)
    settings = get_settings()
    passages = [
        GroundedPassage(
            document_id=str(doc.id),
            title=doc.title,
            document_type=doc.document_type,
            proclamation_number=doc.proclamation_number,
            article_number=c.article_number,
            page_number=c.page_number,
            verification_status=doc.verification_status,
            is_demo=doc.is_demo,
            excerpt=c.content[:400],
            score=1.0,
            source_url=f"/api/v1/documents/{doc.id}/file",
            amendment_status=doc.amendment_status,
            repeal_status=doc.repeal_status,
        )
        for c in doc.chunks[:5]
    ]
    rag = generate_grounded_rag_answer(
        question=f"Summarize key provisions, scope, and legal status of {doc.title}.",
        language=doc.language if doc.language in ("en", "am") else "en",
        passages=passages,
        openai_api_key=settings.openai_api_key,
        openai_chat_model=settings.openai_chat_model,
        answer_with_openai=settings.answer_with_openai,
        low_confidence=not bool(passages),
    )
    key_articles: list[str] = []
    for c in doc.chunks[:20]:
        label = c.article_number or c.section_title
        if label and label not in key_articles:
            key_articles.append(label)
    db.commit()
    return DocumentAnalysisOut(
        document_id=doc.id,
        title=doc.title,
        proclamation_number=doc.proclamation_number,
        amendment_status=doc.amendment_status,
        repeal_status=doc.repeal_status,
        verification_status=doc.verification_status,
        effective_date_rule=doc.effective_date_rule,
        key_articles=key_articles[:10],
        summary=rag.answer,
        disclaimer=rag.disclaimer,
    )


def _detail(db: Session, document: LegalDocument) -> DocumentDetail:
    payload = serialize_document(document).model_dump()
    payload["download_url"] = f"/api/v1/documents/{document.id}/file"
    payload["chunks"] = [serialize_chunk(c) for c in document.chunks[:250]]
    payload["versions"] = [DocumentVersionOut.model_validate(v) for v in document.versions[:20]]
    payload["processing_jobs"] = [serialize_job(j, document.title) for j in document.processing_jobs[:10]]
    related = (
        db.query(LegalDocument)
        .filter(
            LegalDocument.id != document.id,
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
            LegalDocument.document_type == document.document_type,
        )
        .order_by(LegalDocument.access_count.desc())
        .limit(4)
        .all()
    )
    payload["related_documents"] = [serialize_document(d) for d in related]
    return DocumentDetail(**payload)
