"""User bookmark management endpoints (documents and court cases)."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.orm import Bookmark, CourtCase, LegalDocument, User
from app.models.schemas import BookmarkCreateRequest, BookmarkOut
from app.services.serializers import serialize_bookmark

router = APIRouter()


@router.get("", response_model=list[BookmarkOut])
def list_bookmarks(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BookmarkOut]:
    rows = (
        db.query(Bookmark)
        .filter(Bookmark.user_id == user.id)
        .order_by(Bookmark.created_at.desc())
        .all()
    )
    return [serialize_bookmark(b) for b in rows]


@router.post("", response_model=BookmarkOut, status_code=201)
def create_bookmark(
    body: BookmarkCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookmarkOut:
    if not body.document_id and not body.case_id:
        raise HTTPException(status_code=422, detail="Provide either document_id or case_id.")

    if body.document_id:
        doc = db.get(LegalDocument, body.document_id)
        if doc is None:
            raise HTTPException(status_code=404, detail="Document not found.")
        existing = (
            db.query(Bookmark)
            .filter(Bookmark.user_id == user.id, Bookmark.document_id == body.document_id)
            .one_or_none()
        )
        if existing:
            return serialize_bookmark(existing)

    if body.case_id:
        case = db.get(CourtCase, body.case_id)
        if case is None:
            raise HTTPException(status_code=404, detail="Court case not found.")
        existing = (
            db.query(Bookmark)
            .filter(Bookmark.user_id == user.id, Bookmark.case_id == body.case_id)
            .one_or_none()
        )
        if existing:
            return serialize_bookmark(existing)

    bookmark = Bookmark(
        user_id=user.id,
        document_id=body.document_id,
        case_id=body.case_id,
        notes=body.notes.strip()[:500] if body.notes else None,
    )
    db.add(bookmark)
    db.commit()
    db.refresh(bookmark)
    return serialize_bookmark(bookmark)


@router.delete("/{bookmark_id}", status_code=204)
def delete_bookmark(
    bookmark_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    bookmark = (
        db.query(Bookmark)
        .filter(Bookmark.id == bookmark_id, Bookmark.user_id == user.id)
        .one_or_none()
    )
    if bookmark is None:
        raise HTTPException(status_code=404, detail="Bookmark not found.")
    db.delete(bookmark)
    db.commit()
    return Response(status_code=204)
