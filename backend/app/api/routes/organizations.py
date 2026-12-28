"""Institutional & team workspace endpoints: Law Firm shared seats, University licenses, Enterprise private collections & API keys."""

from __future__ import annotations

import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models.orm import (
    ApiKey,
    AuditLog,
    LegalDocument,
    Organization,
    OrganizationMember,
    Plan,
    Subscription,
    User,
)
from app.models.schemas import (
    ApiKeyCreatedOut,
    ApiKeyCreateRequest,
    ApiKeyOut,
    DocumentOut,
    OrganizationCreateRequest,
    OrganizationInviteRequest,
    OrganizationMemberOut,
    OrganizationMemberUpdateRequest,
    OrganizationOut,
)
from app.services.serializers import serialize_document, serialize_org_member, serialize_organization
from app.services.subscriptions import (
    PlanUpgradeRequiredError,
    activate_plan_for_user,
    get_entitlement_context,
    hash_api_key,
)

router = APIRouter()


def _require_org_membership(db: Session, org_id: UUID, user: User, *, admin_only: bool = False) -> Organization:
    org = db.get(Organization, org_id)
    if org is None or not org.is_active:
        raise HTTPException(status_code=404, detail="Organization workspace not found.")
    if user.role in ("admin", "super_admin"):
        return org
    member = (
        db.query(OrganizationMember)
        .filter(
            OrganizationMember.organization_id == org.id,
            OrganizationMember.user_id == user.id,
            OrganizationMember.status == "active",
        )
        .one_or_none()
    )
    if member is None:
        raise HTTPException(status_code=403, detail="You are not an active member of this organization.")
    if admin_only and member.member_role not in ("owner", "admin", "lecturer") and org.owner_user_id != user.id:
        raise HTTPException(status_code=403, detail="Workspace administrator or owner permissions required.")
    return org


@router.get("/me", response_model=list[OrganizationOut])
def my_organizations(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OrganizationOut]:
    orgs = (
        db.query(Organization)
        .join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
        .filter(OrganizationMember.user_id == user.id, OrganizationMember.status == "active")
        .order_by(Organization.created_at.desc())
        .all()
    )
    out: list[OrganizationOut] = []
    for org in orgs:
        priv_count = (
            db.query(LegalDocument)
            .filter(LegalDocument.organization_id == org.id, LegalDocument.is_archived.is_(False))
            .count()
        )
        out.append(serialize_organization(org, private_docs_count=priv_count))
    return out


@router.post("", response_model=OrganizationOut, status_code=201)
def create_organization(
    body: OrganizationCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrganizationOut:
    ctx = get_entitlement_context(db, user)
    if not ctx.is_admin_bypass and not ctx.has_feature("shared_workspace"):
        raise PlanUpgradeRequiredError(
            "Creating a team or institutional workspace requires a Law Firm, University, or Enterprise plan.",
            feature="shared_workspace",
            required_plan="law_firm",
            current_plan=ctx.plan.code,
        )
    if body.org_type == "enterprise" and not ctx.is_admin_bypass and not ctx.has_feature("private_collections"):
        raise PlanUpgradeRequiredError(
            "Enterprise private workspaces require an Enterprise plan.",
            feature="private_collections",
            required_plan="enterprise",
            current_plan=ctx.plan.code,
        )

    plan = db.query(Plan).filter(Plan.code == body.org_type).one_or_none() or ctx.plan
    _, org = activate_plan_for_user(
        db,
        user=user,
        plan=plan,
        organization_name=body.name,
        license_domain=body.license_domain,
        actor_id=user.id,
        reason="organization.created",
    )
    db.commit()
    db.refresh(org)
    return serialize_organization(org, private_docs_count=0)


@router.post("/{org_id}/members", response_model=OrganizationMemberOut, status_code=201)
def add_organization_member(
    org_id: UUID,
    body: OrganizationInviteRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrganizationMemberOut:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    email = body.email.strip().lower()
    if org.org_type == "university" and org.license_domain:
        domain = email.split("@")[-1]
        if domain != org.license_domain.lower():
            raise HTTPException(
                status_code=422,
                detail=f"University license requires an email under '@{org.license_domain}'.",
            )

    active_count = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.organization_id == org.id, OrganizationMember.status == "active")
        .count()
    )
    if active_count >= org.seat_limit:
        raise PlanUpgradeRequiredError(
            f"Seat limit reached ({active_count}/{org.seat_limit}) for '{org.name}'. Upgrade seats or plan.",
            feature="shared_workspace",
            required_plan="university" if org.org_type == "law_firm" else "enterprise",
            current_plan=org.org_type,
            quota_exceeded=True,
            limit=org.seat_limit,
            used=active_count,
        )

    target = db.query(User).filter(User.email == email).one_or_none()
    if target is None:
        raise HTTPException(
            status_code=404,
            detail="No Mizan account exists with that email yet. Ask the user to register first.",
        )

    existing = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.organization_id == org.id, OrganizationMember.user_id == target.id)
        .one_or_none()
    )
    if existing is not None:
        existing.member_role = body.member_role
        existing.status = "active"
        member = existing
    else:
        member = OrganizationMember(
            organization_id=org.id,
            user_id=target.id,
            member_role=body.member_role,
            status="active",
        )
        db.add(member)

    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="organization.member_added",
            resource_type="organization",
            resource_id=str(org.id),
            details_json={"member_email": email, "member_role": body.member_role},
        )
    )
    db.commit()
    db.refresh(member)
    return serialize_org_member(member)


@router.patch("/{org_id}/members/{member_id}", response_model=OrganizationMemberOut)
def update_organization_member(
    org_id: UUID,
    member_id: UUID,
    body: OrganizationMemberUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrganizationMemberOut:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    member = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.id == member_id, OrganizationMember.organization_id == org.id)
        .one_or_none()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found.")
    if body.member_role is not None:
        member.member_role = body.member_role
    if body.status is not None:
        member.status = body.status
    db.commit()
    db.refresh(member)
    return serialize_org_member(member)


@router.delete("/{org_id}/members/{member_id}", status_code=204)
def remove_organization_member(
    org_id: UUID,
    member_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    member = (
        db.query(OrganizationMember)
        .filter(OrganizationMember.id == member_id, OrganizationMember.organization_id == org.id)
        .one_or_none()
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.user_id == org.owner_user_id:
        raise HTTPException(status_code=400, detail="Organization owner cannot be removed.")
    db.delete(member)
    db.commit()
    return Response(status_code=204)


@router.get("/{org_id}/documents", response_model=list[DocumentOut])
def list_private_documents(
    org_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    org = _require_org_membership(db, org_id, user)
    rows = (
        db.query(LegalDocument)
        .filter(
            LegalDocument.organization_id == org.id,
            LegalDocument.is_archived.is_(False),
        )
        .order_by(LegalDocument.created_at.desc())
        .all()
    )
    return [serialize_document(d) for d in rows]


@router.get("/{org_id}/api-keys", response_model=list[ApiKeyOut])
def list_api_keys(
    org_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApiKeyOut]:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    ctx = get_entitlement_context(db, user)
    if not ctx.is_admin_bypass and not ctx.has_feature("api_access"):
        raise PlanUpgradeRequiredError(
            "API keys require an Enterprise subscription.",
            feature="api_access",
            required_plan="enterprise",
            current_plan=ctx.plan.code,
        )
    keys = (
        db.query(ApiKey)
        .filter(ApiKey.organization_id == org.id)
        .order_by(ApiKey.created_at.desc())
        .all()
    )
    return [
        ApiKeyOut(
            id=k.id,
            name=k.name,
            key_prefix=k.key_prefix,
            is_active=k.is_active,
            last_used_at=k.last_used_at,
            created_at=k.created_at,
        )
        for k in keys
    ]


@router.post("/{org_id}/api-keys", response_model=ApiKeyCreatedOut, status_code=201)
def create_api_key(
    org_id: UUID,
    body: ApiKeyCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApiKeyCreatedOut:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    ctx = get_entitlement_context(db, user)
    if not ctx.is_admin_bypass and not ctx.has_feature("api_access"):
        raise PlanUpgradeRequiredError(
            "Programmatic API keys require an Enterprise subscription.",
            feature="api_access",
            required_plan="enterprise",
            current_plan=ctx.plan.code,
        )
    raw = "mzn_live_" + secrets.token_urlsafe(28)
    key = ApiKey(
        organization_id=org.id,
        user_id=user.id,
        name=body.name.strip()[:120],
        key_prefix=raw[:14],
        key_hash=hash_api_key(raw),
        is_active=True,
    )
    db.add(key)
    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="organization.api_key_created",
            resource_type="api_key",
            resource_id=str(org.id),
            details_json={"name": key.name, "prefix": key.key_prefix},
        )
    )
    db.commit()
    db.refresh(key)
    return ApiKeyCreatedOut(
        id=key.id,
        name=key.name,
        key_prefix=key.key_prefix,
        is_active=key.is_active,
        last_used_at=key.last_used_at,
        created_at=key.created_at,
        raw_key=raw,
    )


@router.delete("/{org_id}/api-keys/{key_id}", status_code=204)
def revoke_api_key(
    org_id: UUID,
    key_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    org = _require_org_membership(db, org_id, user, admin_only=True)
    key = db.query(ApiKey).filter(ApiKey.id == key_id, ApiKey.organization_id == org.id).one_or_none()
    if key is None:
        raise HTTPException(status_code=404, detail="API key not found.")
    db.delete(key)
    db.commit()
    return Response(status_code=204)
