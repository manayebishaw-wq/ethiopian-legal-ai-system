"""Argon2id password hashing, JWT access tokens, refresh token helpers, and HTTP-only cookie utilities."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import Response

from app.core.config import get_settings

ALGORITHM = "HS256"
ACCESS_COOKIE_NAME = "mizan_access_token"
REFRESH_COOKIE_NAME = "mizan_refresh_token"

_argon2 = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)


def hash_password(password: str) -> str:
    """Hash a password using Argon2id."""
    return _argon2.hash(password)


def verify_password(password: str, stored: str) -> bool:
    """Verify Argon2id hashes, with backwards-compatible verification for legacy PBKDF2 hashes."""
    if not stored:
        return False
    if stored.startswith("$argon2"):
        try:
            return _argon2.verify(stored, password)
        except (VerifyMismatchError, InvalidHashError, ValueError):
            return False
    try:
        algorithm, iterations, salt, digest = stored.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        check = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            int(iterations),
        )
        return hmac.compare_digest(check.hex(), digest)
    except (ValueError, TypeError):
        return False


def needs_password_rehash(stored: str) -> bool:
    """Return True if stored hash is legacy PBKDF2 or outdated Argon2 parameters."""
    if not stored.startswith("$argon2"):
        return True
    try:
        return _argon2.check_needs_rehash(stored)
    except Exception:
        return True


def create_access_token(user_id: UUID, role: str) -> str:
    """Mint a short-lived signed JWT access token."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "jti": secrets.token_hex(12),
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_minutes),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def create_token(user_id: UUID, role: str) -> str:
    """Backwards-compatible alias for create_access_token."""
    return create_access_token(user_id, role)


def decode_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    settings = get_settings()
    payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
    if payload.get("type") not in (None, "access"):
        raise jwt.InvalidTokenError("Unexpected token type")
    return payload


def generate_opaque_token(nbytes: int = 48) -> str:
    """Generate a cryptographically random URL-safe token."""
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    """Hash a refresh, reset, or verification token using SHA-256."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    """Attach HTTP-only auth cookies for browser sessions."""
    settings = get_settings()
    samesite = settings.cookie_samesite if settings.cookie_samesite in {"lax", "strict", "none"} else "lax"
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=samesite,
        max_age=settings.access_token_minutes * 60,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=samesite,
        max_age=settings.refresh_token_days * 86400,
        path="/api/v1/auth",
    )


def clear_auth_cookies(response: Response) -> None:
    """Remove HTTP-only auth cookies on logout."""
    response.delete_cookie(key=ACCESS_COOKIE_NAME, path="/")
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/v1/auth")
