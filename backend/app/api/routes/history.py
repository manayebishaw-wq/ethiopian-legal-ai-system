"""Authenticated user search history endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.orm import SearchHistory, User
from app.models.schemas import SearchHistoryOut

router = APIRouter()


@router.get("", response_model=list[SearchHistoryOut])
def list_history(
    limit: int = Query(default=50, ge=1, le=200),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SearchHistoryOut]:
    rows = (
        db.query(SearchHistory)
        .filter(SearchHistory.user_id == user.id)
        .order_by(SearchHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    return [SearchHistoryOut.model_validate(item) for item in rows]


@router.delete("/{history_id}", status_code=204)
def delete_history_item(
    history_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    item = (
        db.query(SearchHistory)
        .filter(SearchHistory.id == history_id, SearchHistory.user_id == user.id)
        .one_or_none()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="History record not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=204)


@router.delete("", status_code=204)
def clear_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    db.query(SearchHistory).filter(SearchHistory.user_id == user.id).delete()
    db.commit()
    return Response(status_code=204)
