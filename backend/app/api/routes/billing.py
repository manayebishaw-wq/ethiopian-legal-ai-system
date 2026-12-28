"""Subscription plans, entitlements, upgrades/downgrades, and Ethiopian payment checkout/webhooks (Telebirr & Chapa)."""

from __future__ import annotations

from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import get_settings
from app.models.orm import AuditLog, LegalDocument, Payment, Plan, User
from app.models.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    PaymentOut,
    PlanOut,
    SubscribeRequest,
    SubscriptionStatusResponse,
)
from app.services.payments import (
    PaymentGatewayError,
    complete_verified_payment,
    initiate_payment_checkout,
    verify_chapa_webhook_signature,
    verify_telebirr_webhook_signature,
)
from app.services.seed import ensure_default_plans
from app.services.serializers import (
    serialize_organization,
    serialize_payment,
    serialize_plan,
    serialize_subscription,
)
from app.services.subscriptions import (
    activate_plan_for_user,
    build_usage_summary,
    get_entitlement_context,
)

router = APIRouter()


@router.get("/plans", response_model=list[PlanOut])
def list_plans(db: Session = Depends(get_db)) -> list[PlanOut]:
    ensure_default_plans(db)
    plans = db.query(Plan).filter(Plan.is_active.is_(True)).order_by(Plan.tier_rank.asc()).all()
    return [serialize_plan(p) for p in plans]


@router.get("/my-subscription", response_model=SubscriptionStatusResponse)
def my_subscription(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubscriptionStatusResponse:
    ctx = get_entitlement_context(db, user)
    db.commit()
    settings = get_settings()

    recent_payments = (
        db.query(Payment)
        .filter(Payment.user_id == user.id)
        .order_by(Payment.created_at.desc())
        .limit(15)
        .all()
    )
    org_out = None
    if ctx.organization is not None:
        priv_count = (
            db.query(LegalDocument)
            .filter(
                LegalDocument.organization_id == ctx.organization.id,
                LegalDocument.is_archived.is_(False),
            )
            .count()
        )
        org_out = serialize_organization(ctx.organization, private_docs_count=priv_count)

    return SubscriptionStatusResponse(
        plan=serialize_plan(ctx.plan),
        subscription=serialize_subscription(ctx.subscription) if ctx.subscription else None,
        organization=org_out,
        period_key=ctx.period_key,
        usage=build_usage_summary(ctx),
        recent_payments=[serialize_payment(p) for p in recent_payments],
        payment_mode=settings.payment_mode,
        is_admin_bypass=ctx.is_admin_bypass,
    )


@router.post("/subscribe", response_model=SubscriptionStatusResponse)
def subscribe_plan(
    body: SubscribeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubscriptionStatusResponse:
    """Switch directly to Free (downgrade) or allow Sandbox free trial / downgrade without payment."""
    ensure_default_plans(db)
    plan = db.query(Plan).filter(Plan.code == body.plan_code, Plan.is_active.is_(True)).one_or_none()
    if plan is None:
        raise HTTPException(status_code=404, detail="Subscription plan not found.")

    ctx = get_entitlement_context(db, user)
    # Paid upgrades require checkout unless switching down to Free or admin/enterprise override
    if plan.code != "free" and plan.tier_rank > ctx.plan.tier_rank and not ctx.is_admin_bypass:
        raise HTTPException(
            status_code=402,
            detail="Paid plan upgrades must complete Telebirr or Chapa checkout at /api/v1/billing/checkout.",
        )

    activate_plan_for_user(
        db,
        user=user,
        plan=plan,
        billing_cycle=body.billing_cycle,
        currency=body.currency,
        organization_name=body.organization_name,
        license_domain=body.license_domain,
        actor_id=user.id,
        reason="subscription.downgraded" if plan.tier_rank < ctx.plan.tier_rank else "subscription.switched",
    )
    db.commit()
    return my_subscription(user=user, db=db)


@router.post("/cancel", response_model=SubscriptionStatusResponse)
def cancel_subscription(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubscriptionStatusResponse:
    ctx = get_entitlement_context(db, user)
    if ctx.subscription is not None and ctx.plan.code != "free":
        ctx.subscription.cancel_at_period_end = True
        ctx.subscription.auto_renew = False
        ctx.subscription.updated_at = datetime.now(timezone.utc)
        db.add(
            AuditLog(
                actor_user_id=user.id,
                action="subscription.cancel_scheduled",
                resource_type="subscription",
                resource_id=str(ctx.subscription.id),
                details_json={"plan": ctx.plan.code},
            )
        )
        db.commit()
    return my_subscription(user=user, db=db)


@router.post("/checkout", response_model=CheckoutResponse)
def start_checkout(
    body: CheckoutRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CheckoutResponse:
    ensure_default_plans(db)
    plan = db.query(Plan).filter(Plan.code == body.plan_code, Plan.is_active.is_(True)).one_or_none()
    if plan is None:
        raise HTTPException(status_code=404, detail="Selected subscription plan was not found.")
    settings = get_settings()
    try:
        payment, message = initiate_payment_checkout(
            db,
            user=user,
            plan=plan,
            provider=body.provider,
            billing_cycle=body.billing_cycle,
            currency=body.currency,
            phone_number=body.phone_number,
            organization_name=body.organization_name,
            license_domain=body.license_domain,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PaymentGatewayError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return CheckoutResponse(
        payment=serialize_payment(payment),
        sandbox=settings.payment_mode != "live",
        message=message,
    )


@router.post("/payments/{tx_ref}/confirm-sandbox", response_model=SubscriptionStatusResponse)
def confirm_sandbox_payment(
    tx_ref: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubscriptionStatusResponse:
    settings = get_settings()
    if settings.payment_mode == "live" or settings.environment == "production":
        raise HTTPException(
            status_code=403,
            detail="Sandbox payment confirmation is disabled in live production mode.",
        )
    payment = db.query(Payment).filter(Payment.tx_ref == tx_ref).one_or_none()
    if payment is None or (payment.user_id != user.id and user.role not in ("admin", "super_admin")):
        raise HTTPException(status_code=404, detail="Payment transaction not found.")
    complete_verified_payment(
        db,
        payment,
        provider_ref=f"SANDBOX-{tx_ref}",
        actor_user_id=user.id,
        source="sandbox",
    )
    return my_subscription(user=user, db=db)


@router.post("/verify/{tx_ref}", response_model=PaymentOut)
def verify_payment(
    tx_ref: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payment = db.query(Payment).filter(Payment.tx_ref == tx_ref).one_or_none()
    if payment is None or (payment.user_id != user.id and user.role not in ("admin", "super_admin")):
        raise HTTPException(status_code=404, detail="Payment transaction not found.")
    if payment.status == "paid":
        return serialize_payment(payment)

    settings = get_settings()
    if settings.payment_mode == "live" and payment.provider == "chapa" and settings.chapa_secret_key:
        resp = httpx.get(
            f"{settings.chapa_base_url.rstrip('/')}/transaction/verify/{tx_ref}",
            headers={"Authorization": f"Bearer {settings.chapa_secret_key}"},
            timeout=15.0,
        )
        data = resp.json()
        if resp.status_code == 200 and data.get("status") == "success":
            ref = (data.get("data") or {}).get("reference")
            complete_verified_payment(db, payment, provider_ref=ref, raw_payload=data, source="chapa_verify")

    return serialize_payment(payment)


@router.post("/webhooks/chapa")
async def chapa_webhook(
    request: Request,
    chapa_sig: str | None = Header(default=None, alias="Chapa-Signature"),
    x_chapa_sig: str | None = Header(default=None, alias="x-chapa-signature"),
    db: Session = Depends(get_db),
) -> dict:
    raw = await request.body()
    if not verify_chapa_webhook_signature(raw, chapa_sig or x_chapa_sig):
        raise HTTPException(status_code=401, detail="Invalid Chapa webhook signature.")
    payload = await request.json()
    tx_ref = str(payload.get("tx_ref") or payload.get("trx_ref") or "")
    if not tx_ref:
        raise HTTPException(status_code=400, detail="Missing tx_ref.")
    payment = db.query(Payment).filter(Payment.tx_ref == tx_ref).one_or_none()
    if payment is None:
        raise HTTPException(status_code=404, detail="Payment transaction not found.")
    status = str(payload.get("status") or "").lower()
    if status in ("success", "paid", "completed"):
        complete_verified_payment(
            db,
            payment,
            provider_ref=str(payload.get("reference") or payload.get("ref_id") or "") or None,
            raw_payload=payload,
            source="chapa_webhook",
        )
    else:
        payment.status = "failed"
        payment.raw_callback_json = {**(payment.raw_callback_json or {}), "callback": payload}
        db.commit()
    return {"status": "ok", "tx_ref": tx_ref}


@router.post("/webhooks/telebirr")
async def telebirr_webhook(
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    payload = await request.json()
    if not verify_telebirr_webhook_signature(payload):
        raise HTTPException(status_code=401, detail="Invalid Telebirr callback signature.")
    tx_ref = str(payload.get("outTradeNo") or payload.get("tx_ref") or "")
    if not tx_ref:
        raise HTTPException(status_code=400, detail="Missing outTradeNo.")
    payment = db.query(Payment).filter(Payment.tx_ref == tx_ref).one_or_none()
    if payment is None:
        raise HTTPException(status_code=404, detail="Payment transaction not found.")
    trade_status = str(payload.get("trade_status") or payload.get("status") or "").upper()
    if trade_status in ("COMPLETED", "SUCCESS", "TRADE_SUCCESS", "PAID"):
        complete_verified_payment(
            db,
            payment,
            provider_ref=str(payload.get("tradeNo") or payload.get("paymentOrderId") or "") or None,
            raw_payload=payload,
            source="telebirr_webhook",
        )
    else:
        payment.status = "failed"
        payment.raw_callback_json = {**(payment.raw_callback_json or {}), "callback": payload}
        db.commit()
    return {"code": 0, "msg": "success", "tx_ref": tx_ref}
