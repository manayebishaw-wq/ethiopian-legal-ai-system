"""Authentication endpoints: registration, login, logout, refresh tokens, password reset, email verification."""

import logging
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.api.deps import client_ip, get_db
from app.core.config import get_settings
from app.core.security import (
    REFRESH_COOKIE_NAME,
    clear_auth_cookies,
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    needs_password_rehash,
    set_auth_cookies,
    verify_password,
)
from app.models.orm import RefreshToken, Role, User
from app.models.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    VerifyEmailRequest,
)
from app.services.audit import record_audit_log
from app.services.subscriptions import ensure_user_subscription, get_entitlement_context

logger = logging.getLogger(__name__)
router = APIRouter()
_attempts: dict[str, list[float]] = {}


def _resolve_role_id(db: Session, role_name: str):
    role = db.query(Role).filter(Role.name == role_name).one_or_none()
    if role is None:
        role = Role(name=role_name, description=f"Auto-created role {role_name}")
        db.add(role)
        db.flush()
    return role.id


def _issue_session(
    db: Session,
    user: User,
    response: Response,
    request: Request | None,
) -> TokenResponse:
    settings = get_settings()
    access = create_access_token(user.id, user.role)
    raw_refresh = generate_opaque_token(48)
    refresh_row = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_days),
        user_agent=(request.headers.get("user-agent") or "")[:300] if request else None,
        ip_address=client_ip(request),
    )
    db.add(refresh_row)
    ensure_user_subscription(db, user)
    tier = get_entitlement_context(db, user).plan.code
    db.commit()
    set_auth_cookies(response, access, raw_refresh)
    return TokenResponse(
        access_token=access,
        refresh_token=raw_refresh,
        email=user.email,
        role=user.role,
        full_name=user.full_name,
        preferred_language=user.preferred_language,
        email_verified=user.email_verified,
        subscription_tier=tier,
    )


@router.post("/register", response_model=TokenResponse)
def register(
    body: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    settings = get_settings()
    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).one_or_none():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    verify_token_raw = generate_opaque_token(32) if settings.email_verification_required else None
    role_id = _resolve_role_id(db, "user")
    user = User(
        email=email,
        full_name=body.full_name.strip()[:200],
        hashed_password=hash_password(body.password),
        role_id=role_id,
        role="user",
        preferred_language=body.preferred_language,
        email_verified=not settings.email_verification_required,
        verification_token_hash=hash_token(verify_token_raw) if verify_token_raw else None,
        is_active=True,
    )
    db.add(user)
    db.flush()
    record_audit_log(
        db,
        actor_user_id=user.id,
        action="auth.register",
        resource_type="user",
        resource_id=user.id,
        details={"email": email, "role": "user"},
        ip_address=client_ip(request),
    )
    if verify_token_raw:
        logger.info("Email verification token issued for %s (token=%s)", email, verify_token_raw)
    return _issue_session(db, user, response, request)


@router.post("/login", response_model=TokenResponse)
def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    email = body.email.strip().lower()
    _guard(email)
    user = db.query(User).filter(User.email == email).one_or_none()
    if user is None or not verify_password(body.password, user.hashed_password):
        _attempts.setdefault(email, []).append(time.time())
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account has been deactivated.")

    _attempts.pop(email, None)
    if needs_password_rehash(user.hashed_password):
        user.hashed_password = hash_password(body.password)

    record_audit_log(
        db,
        actor_user_id=user.id,
        action="auth.login",
        resource_type="user",
        resource_id=user.id,
        details={"email": email},
        ip_address=client_ip(request),
    )
    return _issue_session(db, user, response, request)


@router.post("/refresh", response_model=TokenResponse)
def refresh_session(
    request: Request,
    response: Response,
    body: RefreshRequest | None = None,
    cookie_refresh: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> TokenResponse:
    raw = (body.refresh_token if body and body.refresh_token else None) or cookie_refresh
    if not raw:
        raise HTTPException(status_code=401, detail="Refresh token is required.")

    token_digest = hash_token(raw.strip())
    record = db.query(RefreshToken).filter(RefreshToken.token_hash == token_digest).one_or_none()
    now = datetime.now(timezone.utc)
    if record is None or record.revoked_at is not None or record.expires_at <= now:
        raise HTTPException(status_code=401, detail="Refresh token is invalid or expired.")

    user = db.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=401, detail="Account is unavailable.")

    # Rotate refresh token
    record.revoked_at = now
    return _issue_session(db, user, response, request)


@router.post("/logout", response_model=MessageResponse)
def logout(
    response: Response,
    body: RefreshRequest | None = None,
    cookie_refresh: str | None = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> MessageResponse:
    raw = (body.refresh_token if body and body.refresh_token else None) or cookie_refresh
    if raw:
        record = db.query(RefreshToken).filter(RefreshToken.token_hash == hash_token(raw.strip())).one_or_none()
        if record and record.revoked_at is None:
            record.revoked_at = datetime.now(timezone.utc)
            db.commit()
    clear_auth_cookies(response)
    return MessageResponse(message="Signed out successfully.")


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).one_or_none()
    if user and user.is_active:
        raw_reset = generate_opaque_token(32)
        user.reset_token_hash = hash_token(raw_reset)
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
        record_audit_log(
            db,
            actor_user_id=user.id,
            action="auth.forgot_password",
            resource_type="user",
            resource_id=user.id,
            ip_address=client_ip(request),
        )
        db.commit()
        logger.info("Password reset token generated for %s (token=%s)", email, raw_reset)
    return MessageResponse(
        message="If an account matches that email, password reset instructions have been generated."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    body: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> MessageResponse:
    digest = hash_token(body.token.strip())
    now = datetime.now(timezone.utc)
    user = (
        db.query(User)
        .filter(User.reset_token_hash == digest, User.reset_token_expires_at > now)
        .one_or_none()
    )
    if user is None:
        raise HTTPException(status_code=400, detail="Reset token is invalid or expired.")

    user.hashed_password = hash_password(body.new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    user.updated_at = now
    db.query(RefreshToken).filter(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None)).update(
        {"revoked_at": now}
    )
    record_audit_log(
        db,
        actor_user_id=user.id,
        action="auth.reset_password",
        resource_type="user",
        resource_id=user.id,
        ip_address=client_ip(request),
    )
    db.commit()
    return MessageResponse(message="Password updated. You may now sign in with your new password.")


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(body: VerifyEmailRequest, db: Session = Depends(get_db)) -> MessageResponse:
    digest = hash_token(body.token.strip())
    user = db.query(User).filter(User.verification_token_hash == digest).one_or_none()
    if user is None:
        raise HTTPException(status_code=400, detail="Verification token is invalid.")
    user.email_verified = True
    user.verification_token_hash = None
    user.updated_at = datetime.now(timezone.utc)
    db.commit()
    return MessageResponse(message="Email verified successfully.")


def _guard(email: str) -> None:
    now = time.time()
    recent = [stamp for stamp in _attempts.get(email, []) if now - stamp < 300]
    _attempts[email] = recent
    if len(recent) >= 8:
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again in a few minutes.")
