"""Authenticated user profile, password change, and personal dashboard endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import client_ip, get_current_user, get_db
from app.core.security import hash_password, verify_password
from app.models.orm import (
    Bookmark,
    Conversation,
    LegalDocument,
    RefreshToken,
    SearchHistory,
    User,
)
from app.models.schemas import (
    BookmarkOut,
    ChangePasswordRequest,
    DocumentOut,
    MessageResponse,
    SearchHistoryOut,
    UserDashboardResponse,
    UserOut,
    UserUpdateRequest,
)
from app.services.audit import record_audit_log
from app.services.serializers import serialize_bookmark, serialize_document
from app.services.subscriptions import get_entitlement_context

router = APIRouter()


def _serialize_user_out(db: Session, user: User) -> UserOut:
    out = UserOut.model_validate(user)
    out.subscription_tier = get_entitlement_context(db, user).plan.code
    return out


@router.get("/me", response_model=UserOut)
def get_me(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    out = _serialize_user_out(db, user)
    db.commit()
    return out


@router.patch("/me", response_model=UserOut)
def update_me(
    body: UserUpdateRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    if body.full_name is not None:
        user.full_name = body.full_name.strip()[:200]
    if body.preferred_language is not None:
        user.preferred_language = body.preferred_language
    user.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=user.id,
        action="user.update_profile",
        resource_type="user",
        resource_id=user.id,
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(user)
    return _serialize_user_out(db, user)


@router.patch("/me/password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    now = datetime.now(timezone.utc)
    user.hashed_password = hash_password(body.new_password)
    user.updated_at = now
    db.query(RefreshToken).filter(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None)).update(
        {"revoked_at": now}
    )
    record_audit_log(
        db,
        actor_user_id=user.id,
        action="user.change_password",
        resource_type="user",
        resource_id=user.id,
        ip_address=client_ip(request),
    )
    db.commit()
    return MessageResponse(message="Password updated successfully.")


@router.get("/me/dashboard", response_model=UserDashboardResponse)
def user_dashboard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserDashboardResponse:
    bookmarks_count = db.query(func.count(Bookmark.id)).filter(Bookmark.user_id == user.id).scalar() or 0
    searches_count = db.query(func.count(SearchHistory.id)).filter(SearchHistory.user_id == user.id).scalar() or 0
    conversations_count = db.query(func.count(Conversation.id)).filter(Conversation.user_id == user.id).scalar() or 0

    recent_searches = (
        db.query(SearchHistory)
        .filter(SearchHistory.user_id == user.id)
        .order_by(SearchHistory.created_at.desc())
        .limit(8)
        .all()
    )
    saved_bookmarks = (
        db.query(Bookmark)
        .filter(Bookmark.user_id == user.id)
        .order_by(Bookmark.created_at.desc())
        .limit(8)
        .all()
    )
    recent_docs = (
        db.query(LegalDocument)
        .filter(
            LegalDocument.is_archived.is_(False),
            LegalDocument.processing_status.in_(("published", "ready")),
        )
        .order_by(LegalDocument.created_at.desc())
        .limit(6)
        .all()
    )

    return UserDashboardResponse(
        user=_serialize_user_out(db, user),
        bookmarks_count=bookmarks_count,
        searches_count=searches_count,
        conversations_count=conversations_count,
        recent_searches=[SearchHistoryOut.model_validate(item) for item in recent_searches],
        saved_documents=[serialize_bookmark(b) for b in saved_bookmarks],
        recent_documents=[serialize_document(d) for d in recent_docs],
    )
