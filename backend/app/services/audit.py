"""Audit logging service for security-sensitive actions and administrative changes."""

import logging
from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.orm import AuditLog

logger = logging.getLogger(__name__)


def record_audit_log(
    db: Session,
    *,
    actor_user_id: UUID | None,
    action: str,
    resource_type: str,
    resource_id: str | UUID | None = None,
    details: dict[str, Any] | None = None,
    ip_address: str | None = None,
    commit: bool = False,
) -> AuditLog:
    entry = AuditLog(
        actor_user_id=actor_user_id,
        action=action[:120],
        resource_type=resource_type[:64],
        resource_id=str(resource_id)[:120] if resource_id is not None else None,
        details_json=details or {},
        ip_address=ip_address[:64] if ip_address else None,
    )
    db.add(entry)
    if commit:
        db.commit()
    else:
        db.flush()
    return entry
