"""Ethiopian payment integration service for Telebirr & Chapa (plus sandbox/manual institutional verification)."""

from __future__ import annotations

import hashlib
import hmac
import logging
import re
import uuid
from datetime import datetime, timezone

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.orm import AuditLog, Payment, Plan, User
from app.services.subscriptions import activate_plan_for_user

logger = logging.getLogger(__name__)

_ETH_PHONE_RE = re.compile(r"^(?:\+?251|0)(?:9|7)\d{8}$")


class PaymentGatewayError(RuntimeError):
    pass


def normalize_ethiopian_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    digits = re.sub(r"[\s\-()]", "", phone.strip())
    if not _ETH_PHONE_RE.match(digits):
        raise ValueError("Enter a valid Ethiopian phone number (e.g. 0911223344 or +251911223344).")
    if digits.startswith("0"):
        return "+251" + digits[1:]
    if not digits.startswith("+"):
        return "+" + digits
    return digits


def server_plan_price(plan: Plan, *, billing_cycle: str, currency: str) -> float:
    if currency == "USD":
        return float(plan.price_usd_yearly if billing_cycle == "yearly" else plan.price_usd_monthly)
    return float(plan.price_etb_yearly if billing_cycle == "yearly" else plan.price_etb_monthly)


def initiate_payment_checkout(
    db: Session,
    *,
    user: User,
    plan: Plan,
    provider: str,
    billing_cycle: str = "monthly",
    currency: str = "ETB",
    phone_number: str | None = None,
    organization_name: str | None = None,
    license_domain: str | None = None,
) -> tuple[Payment, str]:
    """Initialize a server-priced payment transaction for Chapa, Telebirr, or manual bank transfer."""
    settings = get_settings()
    if plan.code == "free":
        raise ValueError("The Free plan does not require payment; switch directly via /subscribe.")

    clean_phone: str | None = None
    if provider == "telebirr":
        clean_phone = normalize_ethiopian_phone(phone_number) if phone_number else None
        if clean_phone is None and settings.payment_mode == "live":
            raise ValueError("A Telebirr Ethiopian phone number (09... / +2519...) is required.")

    amount = server_plan_price(plan, billing_cycle=billing_cycle, currency=currency)
    if amount <= 0:
        raise ValueError("This plan has no configured charge amount.")

    tx_ref = f"MZN-{provider.upper()}-{uuid.uuid4().hex[:12].upper()}"
    checkout_url: str | None = None
    provider_ref: str | None = None
    status = "initiated"
    message = ""

    intent = {
        "organization_name": organization_name,
        "license_domain": license_domain,
        "sandbox": settings.payment_mode != "live",
    }

    if settings.payment_mode == "live":
        if provider == "chapa":
            if not settings.chapa_secret_key:
                raise PaymentGatewayError(
                    "CHAPA_SECRET_KEY is not configured. Set CHAPA_SECRET_KEY in backend/.env or switch PAYMENT_MODE=sandbox."
                )
            payload = {
                "amount": str(int(amount) if amount.is_integer() else round(amount, 2)),
                "currency": currency,
                "email": user.email,
                "first_name": (user.full_name or user.email.split("@")[0])[:80],
                "tx_ref": tx_ref,
                "callback_url": f"{settings.api_public_url}/api/v1/billing/webhooks/chapa",
                "return_url": f"{settings.app_public_url}/pricing?tx_ref={tx_ref}",
                "customization[title]": f"Mizan Legal AI — {plan.name_en}",
                "customization[description]": f"{plan.name_en} ({billing_cycle}) subscription",
            }
            resp = httpx.post(
                f"{settings.chapa_base_url.rstrip('/')}/transaction/initialize",
                json=payload,
                headers={"Authorization": f"Bearer {settings.chapa_secret_key}"},
                timeout=20.0,
            )
            data = resp.json()
            if resp.status_code >= 400 or data.get("status") != "success":
                raise PaymentGatewayError(f"Chapa initialization failed: {data.get('message', resp.text)}")
            checkout_url = (data.get("data") or {}).get("checkout_url")
            message = "Chapa checkout session created. Redirect user to checkout_url."
        elif provider == "telebirr":
            if not (settings.telebirr_app_id and settings.telebirr_app_key and settings.telebirr_short_code):
                raise PaymentGatewayError(
                    "Telebirr credentials (TELEBIRR_APP_ID / APP_KEY / SHORT_CODE) are not configured. "
                    "Configure credentials or use PAYMENT_MODE=sandbox."
                )
            # Construct signed Fabric / H5 trade order request payload per Telebirr Merchant spec
            sign_source = (
                f"appid={settings.telebirr_app_id}&merch_code={settings.telebirr_short_code}"
                f"&nonce_str={tx_ref}&notify_url={settings.api_public_url}/api/v1/billing/webhooks/telebirr"
                f"&outTradeNo={tx_ref}&totalAmount={amount:.2f}&key={settings.telebirr_app_key}"
            )
            signature = hashlib.sha256(sign_source.encode("utf-8")).hexdigest().upper()
            intent["telebirr_signed_digest"] = signature[:24]
            checkout_url = f"{settings.telebirr_base_url.rstrip('/')}/payment/h5?outTradeNo={tx_ref}"
            message = "Telebirr live payment order prepared. Awaiting Telebirr gateway confirmation webhook."
        else:
            status = "pending"
            message = (
                "Institutional bank transfer reference generated. An administrator will approve your payment "
                "after verifying the deposit slip."
            )
    else:
        checkout_url = f"{settings.app_public_url.rstrip('/')}/pricing?checkout={tx_ref}&provider={provider}"
        if provider == "telebirr":
            message = (
                f"Telebirr sandbox checkout initiated ({amount:.0f} {currency}) for "
                f"{clean_phone or 'Telebirr SuperApp'}. Complete sandbox confirmation or wait for admin approval."
            )
        elif provider == "chapa":
            message = (
                f"Chapa sandbox checkout initiated ({amount:.0f} {currency}). "
                "Complete sandbox confirmation or configure CHAPA_SECRET_KEY for live checkout."
            )
        else:
            status = "pending"
            message = (
                f"Bank / institutional purchase order created ({amount:.0f} {currency}). "
                "Use sandbox confirm or Admin Payment Approval to activate seats."
            )

    payment = Payment(
        user_id=user.id,
        plan_id=plan.id,
        provider=provider,
        tx_ref=tx_ref,
        provider_ref=provider_ref,
        amount=amount,
        currency=currency,
        billing_cycle=billing_cycle,
        status=status,
        checkout_url=checkout_url,
        phone_number=clean_phone,
        raw_callback_json={"intent": intent},
    )
    db.add(payment)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="payment.initiated",
            resource_type="payment",
            resource_id=str(payment.id),
            details_json={"tx_ref": tx_ref, "provider": provider, "plan": plan.code, "amount": amount},
        )
    )
    db.commit()
    db.refresh(payment)
    return payment, message


def complete_verified_payment(
    db: Session,
    payment: Payment,
    *,
    provider_ref: str | None = None,
    raw_payload: dict | None = None,
    actor_user_id=None,
    source: str = "verified",
) -> Payment:
    """Idempotently mark a Payment paid and activate the corresponding Subscription (+ Organization)."""
    if payment.status == "paid":
        return payment

    now = datetime.now(timezone.utc)
    user = db.get(User, payment.user_id)
    plan = db.get(Plan, payment.plan_id)
    if user is None or plan is None:
        raise ValueError("Associated user or plan record not found.")

    intent = (payment.raw_callback_json or {}).get("intent") or {}
    sub, org = activate_plan_for_user(
        db,
        user=user,
        plan=plan,
        billing_cycle=payment.billing_cycle,
        currency=payment.currency,
        organization_name=intent.get("organization_name"),
        license_domain=intent.get("license_domain"),
        actor_id=actor_user_id or user.id,
        reason=f"subscription.activated_{source}",
    )

    payment.subscription_id = sub.id
    payment.organization_id = org.id if org else None
    payment.status = "paid"
    if provider_ref:
        payment.provider_ref = provider_ref[:200]
    if raw_payload:
        merged = dict(payment.raw_callback_json or {})
        merged["callback"] = raw_payload
        payment.raw_callback_json = merged
    payment.verified_at = now
    payment.updated_at = now

    db.add(
        AuditLog(
            actor_user_id=actor_user_id or user.id,
            action="payment.paid",
            resource_type="payment",
            resource_id=str(payment.id),
            details_json={"tx_ref": payment.tx_ref, "provider": payment.provider, "plan": plan.code, "source": source},
        )
    )
    db.commit()
    db.refresh(payment)
    return payment


def verify_chapa_webhook_signature(raw_body: bytes, signature: str | None) -> bool:
    settings = get_settings()
    secret = settings.chapa_webhook_secret or settings.chapa_secret_key
    if not secret:
        return settings.payment_mode != "live"
    if not signature:
        return False
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature.strip())


def verify_telebirr_webhook_signature(payload: dict) -> bool:
    settings = get_settings()
    if not settings.telebirr_app_key:
        return settings.payment_mode != "live"
    sig = str(payload.get("sign") or "")
    tx_ref = str(payload.get("outTradeNo") or payload.get("tx_ref") or "")
    if not (sig and tx_ref):
        return False
    expected = hmac.new(settings.telebirr_app_key.encode("utf-8"), tx_ref.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)
