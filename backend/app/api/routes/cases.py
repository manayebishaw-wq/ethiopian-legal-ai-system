"""Dedicated court case information retrieval endpoints (separate from legislation)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ai_engine.retrieval.hybrid_search import cross_lingual_expansions, extract_query_tokens
from app.api.deps import client_ip, get_db, get_optional_user
from app.core.legal_catalogue import extract_volume_number_token
from app.models.orm import CourtCase, User
from app.models.schemas import CaseDetailOut, CaseListResponse, CaseSearchRequest, SimilarCaseComparisonOut
from app.services.case_similarity import compare_court_cases, score_case_query_match
from app.services.serializers import serialize_case, serialize_case_detail
from app.services.subscriptions import check_and_consume_feature

router = APIRouter()

EMPTY_CASES_NOTICE = (
    "The Ethiopian court case decision collection is not yet populated. "
    "No synthetic or fabricated judgments are displayed. Administrators can import "
    "authentic court decisions from the Admin Dashboard."
)


@router.get("", response_model=CaseListResponse)
def list_cases(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    court_level: str | None = None,
    volume_number: str | None = None,
    language: str | None = None,
    q: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
) -> CaseListResponse:
    body = CaseSearchRequest(
        query=q or "",
        court_level=court_level,
        volume_number=volume_number,
        language=language,
        page=page,
        page_size=page_size,
    )
    return search_cases(body, db)


@router.post("/search", response_model=CaseListResponse)
def search_cases(body: CaseSearchRequest, db: Session = Depends(get_db)) -> CaseListResponse:
    total_all = db.query(func.count(CourtCase.id)).scalar() or 0
    query = db.query(CourtCase)
    if body.court_name:
        query = query.filter(CourtCase.court_name.ilike(f"%{body.court_name.strip()}%"))
    if body.court_level:
        query = query.filter(CourtCase.court_level == body.court_level)
    if body.volume_number:
        vol = " ".join(body.volume_number.split()).strip()[:64]
        vol_num = extract_volume_number_token(vol)
        if vol_num:
            query = query.filter(
                or_(CourtCase.volume_number.ilike(f"%{vol}%"), CourtCase.volume_number.ilike(f"%{vol_num}%"))
            )
        else:
            query = query.filter(CourtCase.volume_number.ilike(f"%{vol}%"))
    if body.language:
        query = query.filter(CourtCase.language == body.language)
    if body.category_id:
        query = query.filter(CourtCase.category_id == body.category_id)
    if body.date_from:
        query = query.filter(CourtCase.decision_date >= body.date_from)
    if body.date_to:
        query = query.filter(CourtCase.decision_date <= body.date_to)

    q_text = body.query.strip()
    if q_text:
        tokens = extract_query_tokens(q_text, max_tokens=6) + cross_lingual_expansions(q_text, max_terms=4)
        clauses = [
            CourtCase.case_number.ilike(f"%{q_text}%"),
            CourtCase.case_title.ilike(f"%{q_text}%"),
            CourtCase.court_name.ilike(f"%{q_text}%"),
            CourtCase.volume_number.ilike(f"%{q_text}%"),
            CourtCase.subject.ilike(f"%{q_text}%"),
            CourtCase.summary.ilike(f"%{q_text}%"),
            CourtCase.judgment_text.ilike(f"%{q_text}%"),
        ]
        for tok in tokens:
            like = f"%{tok}%"
            clauses.extend(
                [
                    CourtCase.case_number.ilike(like),
                    CourtCase.case_title.ilike(like),
                    CourtCase.subject.ilike(like),
                    CourtCase.summary.ilike(like),
                    CourtCase.judgment_text.ilike(like),
                ]
            )
        pool = query.filter(or_(*clauses)).all()
        ranked = sorted(
            ((score_case_query_match(q_text, c), c) for c in pool),
            key=lambda pair: -pair[0],
        )
        matched = [c for _, c in ranked]
        total = len(matched)
        offset = (body.page - 1) * body.page_size
        items = matched[offset : offset + body.page_size]
    else:
        total = query.count()
        offset = (body.page - 1) * body.page_size
        items = (
            query.order_by(CourtCase.decision_date.desc().nullslast(), CourtCase.created_at.desc())
            .offset(offset)
            .limit(body.page_size)
            .all()
        )

    pages = max(1, (total + body.page_size - 1) // body.page_size)
    return CaseListResponse(
        items=[serialize_case(c) for c in items],
        total=total,
        page=body.page,
        page_size=body.page_size,
        pages=pages,
        collection_populated=total_all > 0,
        notice=EMPTY_CASES_NOTICE if total_all == 0 else None,
    )


@router.get("/{case_id}/similar", response_model=list[SimilarCaseComparisonOut])
def get_similar_cases(
    case_id: UUID,
    limit: int = Query(default=5, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[SimilarCaseComparisonOut]:
    case = db.get(CourtCase, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Court case not found.")
    candidates = db.query(CourtCase).filter(CourtCase.id != case.id).limit(100).all()
    comparisons = compare_court_cases(case, candidates, limit=limit)
    return [
        SimilarCaseComparisonOut(
            case=serialize_case(item["case"]),
            similarity_score=item["similarity_score"],
            similarities=item["similarities"],
            differences=item["differences"],
        )
        for item in comparisons
    ]


@router.get("/{case_id}", response_model=CaseDetailOut)
def get_case(case_id: UUID, db: Session = Depends(get_db)) -> CaseDetailOut:
    case = db.get(CourtCase, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Court case not found.")
    candidates = db.query(CourtCase).filter(CourtCase.id != case.id).limit(100).all()
    comparisons = compare_court_cases(case, candidates, limit=5)
    related = [item["case"] for item in comparisons]
    return serialize_case_detail(case, related_cases=related, similar_comparisons=comparisons)


@router.post("/{case_id}/deep-compare", response_model=list[SimilarCaseComparisonOut])
def deep_compare_cases(
    case_id: UUID,
    request: Request,
    limit: int = Query(default=10, ge=1, le=20),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> list[SimilarCaseComparisonOut]:
    """Professional multi-precedent similarity comparison and statutory cross-check (Professional+)."""
    check_and_consume_feature(
        db,
        user,
        "case_comparison",
        client_key=client_ip(request),
        metadata={"case_id": str(case_id)},
    )
    case = db.get(CourtCase, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Court case not found.")
    candidates = db.query(CourtCase).filter(CourtCase.id != case.id).limit(100).all()
    comparisons = compare_court_cases(case, candidates, limit=limit)
    db.commit()
    return [
        SimilarCaseComparisonOut(
            case=serialize_case(item["case"]),
            similarity_score=item["similarity_score"],
            similarities=item["similarities"],
            differences=item["differences"],
        )
        for item in comparisons
    ]
