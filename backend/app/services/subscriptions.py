"""Subscription entitlements, monthly usage metering, and organization workspace helpers."""

from __future__ import annotations

import hashlib
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.constants import ROLE_HIERARCHY
from app.models.orm import (
    ApiKey,
    AuditLog,
    Organization,
    OrganizationMember,
    Plan,
    Subscription,
    UsageRecord,
    User,
)
from app.services.seed import ensure_default_plans

# Features required by tier when requesting gated capabilities
FEATURE_REQUIRED_PLAN: dict[str, str] = {
    "basic_search": "free",
    "ai_question": "free",
    "advanced_search": "premium",
    "voice_search": "premium",
    "document_analysis": "premium",
    "case_comparison": "professional",
    "shared_workspace": "law_firm",
    "institutional_licensing": "university",
    "private_collections": "enterprise",
    "custom_ai_search": "enterprise",
    "api_access": "enterprise",
}

FEATURE_LABELS: dict[str, str] = {
    "basic_search": "Basic legal document search",
    "ai_question": "AI Legal Assistant questions",
    "advanced_search": "Advanced semantic & cross-lingual AI search",
    "voice_search": "Amharic & English voice search",
    "document_analysis": "AI legal document analysis",
    "case_comparison": "Professional precedent & case similarity comparison",
    "shared_workspace": "Law firm shared workspace & multi-user team seats",
    "institutional_licensing": "University institutional licensing & student/lecturer seats",
    "private_collections": "Enterprise private legal document collections",
    "custom_ai_search": "Enterprise custom AI search over private collections",
    "api_access": "Enterprise programmatic REST API access",
}

# Lightweight in-memory monthly trial counter for unauthenticated anonymous visitors
_anon_usage: dict[tuple[str, str, str], int] = {}
ANON_LIMITS: dict[str, int] = {
    "basic_search": 30,
    "ai_question": 5,
}


class PlanUpgradeRequiredError(Exception):
    """Raised cleanly when a user lacks plan entitlement or exhausts their monthly quota."""

    def __init__(
        self,
        detail: str,
        *,
        feature: str,
        required_plan: str,
        current_plan: str,
        quota_exceeded: bool = False,
        limit: int | None = None,
        used: int | None = None,
    ) -> None:
        super().__init__(detail)
        self.detail = detail
        self.feature = feature
        self.required_plan = required_plan
        self.current_plan = current_plan
        self.quota_exceeded = quota_exceeded
        self.limit = limit
        self.used = used


@dataclass
class EntitlementContext:
    plan: Plan
    subscription: Subscription | None
    organization: Organization | None
    usage_by_feature: dict[str, int]
    period_key: str
    is_admin_bypass: bool = False

    def has_feature(self, feature: str) -> bool:
        if self.is_admin_bypass:
            return True
        if feature == "ai_question":
            return int(self.plan.ai_questions_limit) != 0
        features = self.plan.features_json or {}
        return bool(features.get(feature, False))

    def limit_for(self, feature: str) -> int:
        if self.is_admin_bypass:
            return -1
        if feature == "ai_question":
            return int(self.plan.ai_questions_limit)
        if feature in ("basic_search", "advanced_search"):
            return int(self.plan.search_limit)
        if feature == "voice_search":
            return int(self.plan.voice_search_limit)
        if feature == "document_analysis":
            return int(self.plan.doc_analysis_limit)
        return -1

    def used_for(self, feature: str) -> int:
        if feature in ("basic_search", "advanced_search"):
            return int(self.usage_by_feature.get("basic_search", 0)) + int(
                self.usage_by_feature.get("advanced_search", 0)
            )
        return int(self.usage_by_feature.get(feature, 0))


def current_period_key() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m")


def get_free_plan(db: Session) -> Plan:
    plans = ensure_default_plans(db)
    return plans["free"]


def _active_org_subscription(db: Session, user: User, now: datetime) -> tuple[Subscription, Organization] | None:
    rows = (
        db.query(Subscription, Organization)
        .join(Organization, Organization.id == Subscription.organization_id)
        .join(OrganizationMember, OrganizationMember.organization_id == Organization.id)
        .filter(
            OrganizationMember.user_id == user.id,
            OrganizationMember.status == "active",
            Organization.is_active.is_(True),
            Subscription.status.in_(("active", "trialing")),
        )
        .all()
    )
    valid: list[tuple[int, Subscription, Organization]] = []
    for sub, org in rows:
        if sub.current_period_end and sub.current_period_end < now:
            continue
        if sub.plan:
            valid.append((int(sub.plan.tier_rank), sub, org))
    if not valid:
        return None
    valid.sort(key=lambda item: item[0], reverse=True)
    _, best_sub, best_org = valid[0]
    return best_sub, best_org


def _active_user_subscription(db: Session, user: User, now: datetime) -> Subscription | None:
    subs = (
        db.query(Subscription)
        .filter(
            Subscription.user_id == user.id,
            Subscription.organization_id.is_(None),
            Subscription.status.in_(("active", "trialing")),
        )
        .order_by(Subscription.created_at.desc())
        .all()
    )
    for sub in subs:
        if sub.current_period_end is None or sub.current_period_end >= now:
            return sub
    return None


def ensure_user_subscription(db: Session, user: User) -> Subscription:
    """Guarantee an authenticated user always has an active subscription record (defaulting to Free)."""
    now = datetime.now(timezone.utc)
    existing = _active_user_subscription(db, user, now)
    if existing is not None:
        return existing

    free_plan = get_free_plan(db)
    sub = Subscription(
        user_id=user.id,
        plan_id=free_plan.id,
        status="active",
        billing_cycle="monthly",
        currency="ETB",
        auto_renew=True,
        current_period_start=now,
        current_period_end=None,
    )
    db.add(sub)
    db.flush()
    return sub


def _period_usage_map(
    db: Session,
    *,
    period_key: str,
    user: User | None,
    organization: Organization | None,
) -> dict[str, int]:
    if user is None:
        return {}
    q = db.query(UsageRecord.feature, func.coalesce(func.sum(UsageRecord.quantity), 0)).filter(
        UsageRecord.period_key == period_key
    )
    if organization is not None:
        q = q.filter(UsageRecord.organization_id == organization.id)
    else:
        q = q.filter(UsageRecord.user_id == user.id)
    rows = q.group_by(UsageRecord.feature).all()
    return {str(feat): int(total) for feat, total in rows}


def get_entitlement_context(db: Session, user: User | None) -> EntitlementContext:
    """Resolve effective plan, active subscription, optional organization workspace, and usage counts."""
    ensure_default_plans(db)
    now = datetime.now(timezone.utc)
    period = current_period_key()

    if user is None:
        free_plan = get_free_plan(db)
        return EntitlementContext(
            plan=free_plan,
            subscription=None,
            organization=None,
            usage_by_feature={},
            period_key=period,
            is_admin_bypass=False,
        )

    is_admin = ROLE_HIERARCHY.get(user.role, 0) >= ROLE_HIERARCHY["admin"]
    org_pair = _active_org_subscription(db, user, now)
    personal_sub = ensure_user_subscription(db, user)

    best_sub = personal_sub
    best_org: Organization | None = None
    if org_pair is not None:
        org_sub, org_obj = org_pair
        if org_sub.plan.tier_rank >= personal_sub.plan.tier_rank:
            best_sub = org_sub
            best_org = org_obj

    usage_map = _period_usage_map(db, period_key=period, user=user, organization=best_org)
    return EntitlementContext(
        plan=best_sub.plan,
        subscription=best_sub,
        organization=best_org,
        usage_by_feature=usage_map,
        period_key=period,
        is_admin_bypass=is_admin,
    )


def check_and_consume_feature(
    db: Session,
    user: User | None,
    feature: str,
    *,
    client_key: str | None = None,
    record: bool = True,
    metadata: dict | None = None,
) -> EntitlementContext:
    """Enforce subscription feature access and monthly quota; record usage upon allowance."""
    ctx = get_entitlement_context(db, user)

    if ctx.is_admin_bypass:
        if record and user is not None:
            db.add(
                UsageRecord(
                    user_id=user.id,
                    organization_id=ctx.organization.id if ctx.organization else None,
                    subscription_id=ctx.subscription.id if ctx.subscription else None,
                    feature=feature,
                    period_key=ctx.period_key,
                    quantity=1,
                    metadata_json=metadata or {},
                )
            )
            db.flush()
        return ctx

    required_plan = FEATURE_REQUIRED_PLAN.get(feature, "premium")
    label = FEATURE_LABELS.get(feature, feature.replace("_", " "))

    if not ctx.has_feature(feature):
        if user is None:
            detail = (
                f"{label} requires a '{required_plan.replace('_', ' ').title()}' plan or higher. "
                "Please sign in and upgrade your subscription at /pricing."
            )
        else:
            detail = (
                f"{label} is not included in your current '{ctx.plan.name_en}' plan. "
                f"Upgrade to '{required_plan.replace('_', ' ').title()}' or higher to unlock it."
            )
        raise PlanUpgradeRequiredError(
            detail,
            feature=feature,
            required_plan=required_plan,
            current_plan=ctx.plan.code,
            quota_exceeded=False,
        )

    # Check anonymous trial limits when unauthenticated
    if user is None:
        anon_limit = ANON_LIMITS.get(feature, 0)
        key = (client_key or "anon", ctx.period_key, feature)
        used_anon = _anon_usage.get(key, 0)
        if anon_limit <= 0 or used_anon >= anon_limit:
            raise PlanUpgradeRequiredError(
                f"Guest allowance ({anon_limit}) for {label} reached. Sign in for a Free account or upgrade at /pricing.",
                feature=feature,
                required_plan="premium",
                current_plan="free",
                quota_exceeded=True,
                limit=anon_limit,
                used=used_anon,
            )
        if record:
            _anon_usage[key] = used_anon + 1
        return ctx

    limit = ctx.limit_for(feature)
    used = ctx.used_for(feature)
    if limit == 0 or (limit > 0 and used >= limit):
        next_plan = _next_tier_code(ctx.plan.code)
        raise PlanUpgradeRequiredError(
            f"Monthly quota reached for {label} ({used}/{limit}) on your '{ctx.plan.name_en}' plan. "
            f"Upgrade to '{next_plan.replace('_', ' ').title()}' for higher limits.",
            feature=feature,
            required_plan=next_plan,
            current_plan=ctx.plan.code,
            quota_exceeded=True,
            limit=limit,
            used=used,
        )

    if record:
        db.add(
            UsageRecord(
                user_id=user.id,
                organization_id=ctx.organization.id if ctx.organization else None,
                subscription_id=ctx.subscription.id if ctx.subscription else None,
                feature=feature,
                period_key=ctx.period_key,
                quantity=1,
                metadata_json=metadata or {},
            )
        )
        db.flush()
    return ctx


def _next_tier_code(current: str) -> str:
    order = ["free", "premium", "professional", "law_firm", "university", "enterprise"]
    try:
        idx = order.index(current)
        return order[min(idx + 1, len(order) - 1)]
    except ValueError:
        return "premium"


def _slugify(value: str) -> str:
    cleaned = "".join(c.lower() if c.isalnum() else "-" for c in value.strip())
    parts = [p for p in cleaned.split("-") if p]
    base = "-".join(parts)[:80] or "workspace"
    return f"{base}-{secrets.token_hex(3)}"


def activate_plan_for_user(
    db: Session,
    *,
    user: User,
    plan: Plan,
    billing_cycle: str = "monthly",
    currency: str = "ETB",
    organization_name: str | None = None,
    license_domain: str | None = None,
    actor_id: UUID | None = None,
    reason: str = "subscription.activated",
) -> tuple[Subscription, Organization | None]:
    """Activate `plan` for `user` (downgrading older active personal subs or updating org sub cleanly)."""
    now = datetime.now(timezone.utc)
    period_end: datetime | None = None
    if plan.code != "free":
        days = 365 if billing_cycle == "yearly" else 30
        period_end = now + timedelta(days=days)

    org: Organization | None = None
    if plan.code in ("law_firm", "university", "enterprise"):
        org = (
            db.query(Organization)
            .filter(Organization.owner_user_id == user.id, Organization.org_type == plan.code)
            .order_by(Organization.created_at.desc())
            .first()
        )
        if org is None:
            org = Organization(
                name=(organization_name or f"{user.full_name or user.email.split('@')[0]} {plan.name_en}").strip()[:240],
                slug=_slugify(organization_name or user.email.split("@")[0]),
                org_type=plan.code,
                owner_user_id=user.id,
                license_domain=license_domain.strip().lower()[:160] if license_domain else None,
                seat_limit=plan.max_seats,
                is_active=True,
            )
            db.add(org)
            db.flush()
            owner_role = "owner" if plan.code != "university" else "lecturer"
            db.add(
                OrganizationMember(
                    organization_id=org.id,
                    user_id=user.id,
                    member_role=owner_role,
                    status="active",
                )
            )
        else:
            org.seat_limit = max(org.seat_limit, plan.max_seats)
            if license_domain:
                org.license_domain = license_domain.strip().lower()[:160]
            org.is_active = True
            org.updated_at = now

    # Deactivate prior personal subscriptions when changing personal plan (or downgrading to Free)
    prior_personal = (
        db.query(Subscription)
        .filter(
            Subscription.user_id == user.id,
            Subscription.organization_id.is_(None),
            Subscription.status.in_(("active", "trialing")),
        )
        .all()
    )
    for old in prior_personal:
        old.status = "canceled"
        old.canceled_at = now
        old.updated_at = now

    if org is not None:
        prior_org_subs = (
            db.query(Subscription)
            .filter(Subscription.organization_id == org.id, Subscription.status.in_(("active", "trialing")))
            .all()
        )
        for old in prior_org_subs:
            old.status = "canceled"
            old.canceled_at = now
            old.updated_at = now
    else:
        owned_org_ids = [r[0] for r in db.query(Organization.id).filter(Organization.owner_user_id == user.id).all()]
        if owned_org_ids:
            prior_owned = (
                db.query(Subscription)
                .filter(
                    Subscription.organization_id.in_(owned_org_ids),
                    Subscription.status.in_(("active", "trialing")),
                )
                .all()
            )
            for old in prior_owned:
                old.status = "canceled"
                old.canceled_at = now
                old.updated_at = now

    sub = Subscription(
        user_id=user.id,
        organization_id=org.id if org else None,
        plan_id=plan.id,
        status="active",
        billing_cycle=billing_cycle,
        currency=currency,
        auto_renew=True,
        current_period_start=now,
        current_period_end=period_end,
        cancel_at_period_end=False,
    )
    db.add(sub)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=actor_id or user.id,
            action=reason,
            resource_type="subscription",
            resource_id=str(sub.id),
            details_json={"plan": plan.code, "billing_cycle": billing_cycle, "currency": currency},
        )
    )
    return sub, org


def hash_api_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def verify_api_key_user(db: Session, raw_key: str | None) -> tuple[User, Organization, ApiKey] | None:
    if not raw_key:
        return None
    digest = hash_api_key(raw_key.strip())
    record = db.query(ApiKey).filter(ApiKey.key_hash == digest, ApiKey.is_active.is_(True)).one_or_none()
    if record is None:
        return None
    user = db.get(User, record.user_id)
    org = db.get(Organization, record.organization_id)
    if user is None or not user.is_active or org is None or not org.is_active:
        return None
    record.last_used_at = datetime.now(timezone.utc)
    db.flush()
    return user, org, record


def build_usage_summary(ctx: EntitlementContext) -> list[dict]:
    items = []
    for feat in ("basic_search", "advanced_search", "ai_question", "voice_search", "document_analysis"):
        limit = ctx.limit_for(feat)
        used = int(ctx.usage_by_feature.get(feat, 0))
        items.append(
            {
                "feature": feat,
                "used": used,
                "limit": limit,
                "unlimited": limit < 0,
                "allowed": ctx.has_feature(feat),
            }
        )
    return items
