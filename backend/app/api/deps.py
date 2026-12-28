"""Authentication, role-based access control, and database session dependencies."""

from typing import Callable
from uuid import UUID

from fastapi import Cookie, Depends, Header, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import ROLE_HIERARCHY
from app.core.database import SessionLocal
from app.core.security import ACCESS_COOKIE_NAME, decode_token
from app.models.orm import User
from app.services.subscriptions import get_entitlement_context, verify_api_key_user

bearer = HTTPBearer(auto_error=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _extract_token(
    credentials: HTTPAuthorizationCredentials | None,
    authorization: str | None,
    cookie_token: str | None,
) -> str | None:
    if credentials and credentials.scheme.lower() == "bearer":
        return credentials.credentials
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    if cookie_token:
        return cookie_token.strip()
    return None


def _extract_api_key(x_api_key: str | None) -> str | None:
    return x_api_key.strip() if x_api_key and x_api_key.strip() else None


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    authorization: str | None = Header(default=None),
    cookie_token: str | None = Cookie(default=None, alias=ACCESS_COOKIE_NAME),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> User | None:
    token = _extract_token(credentials, authorization, cookie_token)
    if token:
        try:
            payload = decode_token(token)
            user_id = UUID(str(payload["sub"]))
            user = db.get(User, user_id)
            if user is not None and user.is_active:
                return user
        except Exception:
            return None
    raw_key = _extract_api_key(x_api_key)
    if raw_key:
        verified = verify_api_key_user(db, raw_key)
        if verified is not None:
            api_user, _, _ = verified
            ctx = get_entitlement_context(db, api_user)
            if ctx.has_feature("api_access"):
                db.commit()
                return api_user
    return None


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    authorization: str | None = Header(default=None),
    cookie_token: str | None = Cookie(default=None, alias=ACCESS_COOKIE_NAME),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> User:
    token = _extract_token(credentials, authorization, cookie_token)
    raw_key = _extract_api_key(x_api_key)
    if not token and raw_key:
        verified = verify_api_key_user(db, raw_key)
        if verified is None:
            raise HTTPException(status_code=401, detail="Invalid or revoked API key.")
        api_user, _, _ = verified
        ctx = get_entitlement_context(db, api_user)
        if not ctx.has_feature("api_access"):
            raise HTTPException(status_code=402, detail="API access requires an active Enterprise subscription.")
        db.commit()
        return api_user
    if not token:
        raise HTTPException(
            status_code=401,
            detail="Sign in is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(token)
        user_id = UUID(str(payload["sub"]))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="The session token is invalid or expired.") from exc

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="This account no longer exists.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account has been deactivated.")
    settings = get_settings()
    if settings.email_verification_required and not user.email_verified:
        raise HTTPException(status_code=403, detail="Please verify your email address before continuing.")
    return user


def require_min_role(min_role: str) -> Callable[[User], User]:
    required_level = ROLE_HIERARCHY.get(min_role, 99)

    def _checker(user: User = Depends(get_current_user)) -> User:
        current_level = ROLE_HIERARCHY.get(user.role, 0)
        if current_level < required_level:
            raise HTTPException(status_code=403, detail=f"Requires {min_role} permissions or higher.")
        return user

    return _checker


def require_admin(user: User = Depends(get_current_user)) -> User:
    if ROLE_HIERARCHY.get(user.role, 0) < ROLE_HIERARCHY["admin"]:
        raise HTTPException(status_code=403, detail="Administrator access is required.")
    return user


def require_super_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Super administrator access is required.")
    return user


def client_ip(request: Request | None) -> str | None:
    if request is None:
        return None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    return request.client.host[:64] if request.client else None
