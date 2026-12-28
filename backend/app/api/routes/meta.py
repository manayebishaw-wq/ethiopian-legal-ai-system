"""Health, metadata, categories, and real-time platform statistics endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.constants import COURT_LEVELS, DOCUMENT_TYPES
from app.core.legal_catalogue import (
    CASSATION_VOLUMES,
    COMMENCEMENT_CLAUSE_EN,
    ETHIOPIAN_SEVEN_CODES,
    FEDERAL_NEGARIT_GAZETA_LAWS,
)
from app.models.orm import (
    Category,
    CourtCase,
    DocumentCategory,
    DocumentChunk,
    LegalDocument,
)
from app.models.schemas import CatalogueEntryOut, CategoryOut, MetaResponse, PlatformStatsOut
from app.services.cache import redis_status
from app.services.embeddings import EmbeddingError, current_embedding_identity
from app.services.serializers import serialize_category

router = APIRouter()


@router.get("/health")
def health(db: Session = Depends(get_db)) -> dict:
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="The database is unavailable.") from exc
    return {"status": "ok", "database": "ok", "redis": redis_status()}


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)) -> list[CategoryOut]:
    counts = dict(
        db.query(DocumentCategory.category_id, func.count(DocumentCategory.document_id))
        .join(LegalDocument, LegalDocument.id == DocumentCategory.document_id)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
        )
        .group_by(DocumentCategory.category_id)
        .all()
    )
    rows = db.query(Category).order_by(Category.name_en.asc()).all()
    return [serialize_category(cat, document_count=int(counts.get(cat.id, 0))) for cat in rows]


@router.get("/meta", response_model=MetaResponse)
def meta(db: Session = Depends(get_db)) -> MetaResponse:
    institutions = [
        row[0]
        for row in db.query(LegalDocument.institution)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
            LegalDocument.institution.is_not(None),
        )
        .distinct()
        .order_by(LegalDocument.institution)
        .all()
    ]
    years = sorted(
        {
            row[0]
            for row in db.query(LegalDocument.publication_year)
            .filter(
                LegalDocument.is_archived.is_(False),
                LegalDocument.processing_status.in_(("published", "ready")),
                LegalDocument.publication_year.is_not(None),
            )
            .distinct()
            .all()
        }
    )
    try:
        model = current_embedding_identity()
    except EmbeddingError as exc:
        model = str(exc)

    pub_filter = (
        LegalDocument.is_archived.is_(False),
        LegalDocument.processing_status.in_(("published", "ready")),
    )
    demo_count = db.query(func.count(LegalDocument.id)).filter(LegalDocument.is_demo.is_(True), *pub_filter).scalar() or 0
    total_published = db.query(func.count(LegalDocument.id)).filter(*pub_filter).scalar() or 0
    verified_count = (
        db.query(func.count(LegalDocument.id))
        .filter(*pub_filter, LegalDocument.verification_status == "verified")
        .scalar()
        or 0
    )
    total_passages = (
        db.query(func.count(DocumentChunk.id))
        .join(LegalDocument, LegalDocument.id == DocumentChunk.document_id)
        .filter(*pub_filter)
        .scalar()
        or 0
    )
    total_cases = db.query(func.count(CourtCase.id)).scalar() or 0
    categories = list_categories(db)

    doc_volumes = {
        row[0]
        for row in db.query(LegalDocument.volume_number)
        .filter(*pub_filter, LegalDocument.volume_number.is_not(None))
        .distinct()
        .all()
        if row[0]
    }
    case_volumes = {
        row[0]
        for row in db.query(CourtCase.volume_number)
        .filter(CourtCase.volume_number.is_not(None))
        .distinct()
        .all()
        if row[0]
    }
    volumes = sorted(doc_volumes | case_volumes)

    indexed_procs = {
        (row[0] or "").strip().lower()
        for row in db.query(LegalDocument.proclamation_number)
        .filter(*pub_filter, LegalDocument.proclamation_number.is_not(None))
        .all()
    }
    indexed_vols = {v.strip().lower() for v in case_volumes | doc_volumes}

    def _to_catalogue(entries):
        return [
            CatalogueEntryOut(
                **entry.to_dict(
                    indexed=bool(
                        (entry.proclamation_number and entry.proclamation_number.strip().lower() in indexed_procs)
                        or (entry.section == "cassation" and entry.volume_number.lower() in indexed_vols)
                    )
                )
            )
            for entry in entries
        ]

    return MetaResponse(
        document_types=list(DOCUMENT_TYPES),
        institutions=institutions,
        years=years,
        languages=["en", "am", "mul"],
        volumes=volumes,
        categories=categories,
        court_levels=list(COURT_LEVELS),
        legal_codes=_to_catalogue(ETHIOPIAN_SEVEN_CODES),
        negarit_gazeta_laws=_to_catalogue(FEDERAL_NEGARIT_GAZETA_LAWS),
        cassation_volumes=_to_catalogue(CASSATION_VOLUMES),
        commencement_clause=COMMENCEMENT_CLAUSE_EN,
        demo_count=int(demo_count),
        embedding_model=model,
        stats=PlatformStatsOut(
            total_published_documents=int(total_published),
            total_court_cases=int(total_cases),
            total_indexed_passages=int(total_passages),
            total_categories=len(categories),
            verified_documents_count=int(verified_count),
            supported_languages=["en", "am"],
        ),
    )
