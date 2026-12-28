"""Administrator dashboard, document verification, processing monitoring, user/category/case management, and audit logs."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from ai_engine.privacy import anonymize_case_text
from app.api.deps import client_ip, get_db, require_admin, require_super_admin
from app.core.config import get_settings
from app.models.orm import (
    AuditLog,
    CaseReference,
    Category,
    CourtCase,
    DocumentCategory,
    LegalDocument,
    Organization,
    OrganizationMember,
    Payment,
    Plan,
    ProcessingJob,
    Role,
    SearchHistory,
    Subscription,
    UsageRecord,
    User,
)
from app.models.schemas import (
    AdminDashboardResponse,
    AdminPaymentUpdateRequest,
    AdminSubscriptionUpdateRequest,
    AdminUsageOverviewItem,
    AdminUserOut,
    AdminUserUpdateRequest,
    AuditLogOut,
    CaseCreateRequest,
    CaseDetailOut,
    CaseOut,
    CaseUpdateRequest,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    DocumentOut,
    OrganizationOut,
    PaymentOut,
    PlanOut,
    PlanUpdateRequest,
    ProcessingJobOut,
    SubscriptionOut,
    SystemConfigResponse,
    VerifyDocumentRequest,
)
from app.services.audit import record_audit_log
from app.services.cache import clear_search_cache, redis_status
from app.services.embeddings import current_embedding_identity
from app.services.index_meta import EmbeddingMismatch
from app.services.ingestion import reprocess_document
from app.services.payments import complete_verified_payment
from app.services.seed import ensure_default_plans
from app.services.serializers import (
    serialize_audit,
    serialize_case,
    serialize_case_detail,
    serialize_category,
    serialize_document,
    serialize_job,
    serialize_organization,
    serialize_payment,
    serialize_plan,
    serialize_subscription,
)
from app.services.subscriptions import activate_plan_for_user, current_period_key, get_entitlement_context

router = APIRouter()


@router.get("/dashboard", response_model=AdminDashboardResponse)
def admin_dashboard(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminDashboardResponse:
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_documents = db.query(func.count(LegalDocument.id)).filter(LegalDocument.is_archived.is_(False)).scalar() or 0
    published_documents = (
        db.query(func.count(LegalDocument.id))
        .filter(LegalDocument.is_archived.is_(False), LegalDocument.processing_status.in_(("published", "ready")))
        .scalar()
        or 0
    )
    total_cases = db.query(func.count(CourtCase.id)).scalar() or 0
    pending_processing = (
        db.query(func.count(ProcessingJob.id))
        .filter(ProcessingJob.status.in_(("pending", "uploaded", "processing")))
        .scalar()
        or 0
    )
    failed_ocr_jobs = (
        db.query(func.count(ProcessingJob.id))
        .filter(ProcessingJob.status == "failed")
        .scalar()
        or 0
    )
    needs_review_documents = (
        db.query(func.count(LegalDocument.id))
        .filter(LegalDocument.is_archived.is_(False), LegalDocument.processing_status == "needs_review")
        .scalar()
        or 0
    )
    total_searches = db.query(func.count(SearchHistory.id)).scalar() or 0

    most_accessed = (
        db.query(LegalDocument)
        .filter(LegalDocument.is_archived.is_(False))
        .order_by(LegalDocument.access_count.desc(), LegalDocument.created_at.desc())
        .limit(8)
        .all()
    )
    recent_jobs = (
        db.query(ProcessingJob)
        .order_by(ProcessingJob.created_at.desc())
        .limit(12)
        .all()
    )
    active_paid_subs = (
        db.query(func.count(Subscription.id))
        .join(Plan, Plan.id == Subscription.plan_id)
        .filter(Subscription.status.in_(("active", "trialing")), Plan.code != "free")
        .scalar()
        or 0
    )
    monthly_revenue_etb = (
        db.query(func.coalesce(func.sum(Payment.amount), 0.0))
        .filter(Payment.status == "paid", Payment.currency == "ETB")
        .scalar()
        or 0.0
    )
    monthly_ai_questions = (
        db.query(func.coalesce(func.sum(UsageRecord.quantity), 0))
        .filter(UsageRecord.period_key == current_period_key(), UsageRecord.feature == "ai_question")
        .scalar()
        or 0
    )
    total_orgs = db.query(func.count(Organization.id)).filter(Organization.is_active.is_(True)).scalar() or 0

    return AdminDashboardResponse(
        total_users=int(total_users),
        total_documents=int(total_documents),
        published_documents=int(published_documents),
        total_court_decisions=int(total_cases),
        pending_processing=int(pending_processing),
        failed_ocr_jobs=int(failed_ocr_jobs),
        needs_review_documents=int(needs_review_documents),
        total_searches=int(total_searches),
        active_paid_subscriptions=int(active_paid_subs),
        monthly_revenue_etb=float(monthly_revenue_etb),
        monthly_ai_questions=int(monthly_ai_questions),
        total_organizations=int(total_orgs),
        most_accessed_documents=[serialize_document(d) for d in most_accessed],
        recent_jobs=[serialize_job(j) for j in recent_jobs],
    )


@router.get("/users", response_model=list[AdminUserOut])
def list_users(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminUserOut]:
    users = db.query(User).order_by(User.created_at.desc()).all()
    out: list[AdminUserOut] = []
    for u in users:
        item = AdminUserOut.model_validate(u)
        item.subscription_tier = get_entitlement_context(db, u).plan.code
        out.append(item)
    return out


@router.patch("/users/{user_id}", response_model=AdminUserOut)
def update_user(
    user_id: UUID,
    body: AdminUserUpdateRequest,
    request: Request,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
) -> AdminUserOut:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if body.role is not None:
        role_row = db.query(Role).filter(Role.name == body.role).one_or_none()
        target.role = body.role
        if role_row:
            target.role_id = role_row.id
    if body.is_active is not None:
        if target.id == admin.id and not body.is_active:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own account.")
        target.is_active = body.is_active
    if body.email_verified is not None:
        target.email_verified = body.email_verified
    target.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.user_update",
        resource_type="user",
        resource_id=target.id,
        details=body.model_dump(exclude_none=True),
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(target)
    return AdminUserOut.model_validate(target)


@router.get("/documents", response_model=list[DocumentOut])
def admin_list_documents(
    status: str | None = None,
    verification_status: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    query = db.query(LegalDocument)
    if status:
        query = query.filter(LegalDocument.processing_status == status)
    if verification_status:
        query = query.filter(LegalDocument.verification_status == verification_status)
    rows = query.order_by(LegalDocument.created_at.desc()).limit(limit).all()
    return [serialize_document(d) for d in rows]


@router.get("/processing", response_model=list[ProcessingJobOut])
def list_processing_jobs(
    status: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[ProcessingJobOut]:
    query = db.query(ProcessingJob)
    if status:
        query = query.filter(ProcessingJob.status == status)
    rows = query.order_by(ProcessingJob.created_at.desc()).limit(limit).all()
    return [serialize_job(j) for j in rows]


@router.post("/documents/{document_id}/reprocess", response_model=DocumentOut)
def admin_reprocess(
    document_id: UUID,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> DocumentOut:
    doc = db.get(LegalDocument, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    try:
        doc = reprocess_document(db, doc, actor_id=admin.id)
    except EmbeddingMismatch as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.document_reprocess",
        resource_type="legal_document",
        resource_id=doc.id,
        ip_address=client_ip(request),
        commit=True,
    )
    return serialize_document(doc)


@router.patch("/documents/{document_id}/verify", response_model=DocumentOut)
def verify_document(
    document_id: UUID,
    body: VerifyDocumentRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> DocumentOut:
    doc = db.get(LegalDocument, document_id)
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found.")

    if body.publish and doc.processing_status == "failed":
        raise HTTPException(
            status_code=409,
            detail="Cannot publish a document whose processing or OCR has failed. Reprocess it first.",
        )
    if body.publish and body.verification_status != "verified":
        raise HTTPException(
            status_code=409,
            detail="A document must be marked verified before it can be published.",
        )
    if body.publish and not doc.chunks:
        raise HTTPException(
            status_code=409,
            detail="Cannot publish a document with zero indexed passages.",
        )

    now = datetime.now(timezone.utc)
    doc.verification_status = body.verification_status
    doc.verified_by = admin.id
    doc.verified_at = now
    if body.publish:
        doc.processing_status = "published"
        doc.published_at = now
    elif body.verification_status == "rejected":
        doc.processing_status = "needs_review"
    doc.updated_at = now
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.document_verify",
        resource_type="legal_document",
        resource_id=doc.id,
        details={"verification_status": body.verification_status, "publish": body.publish, "notes": body.notes},
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(doc)
    clear_search_cache()
    return serialize_document(doc)


# ─── Category Management ─────────────────────────────────────────────────────


@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(
    body: CategoryCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CategoryOut:
    if db.query(Category).filter(Category.slug == body.slug).one_or_none():
        raise HTTPException(status_code=409, detail="Category slug already exists.")
    cat = Category(**body.model_dump())
    db.add(cat)
    db.flush()
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.category_create",
        resource_type="category",
        resource_id=cat.id,
        details={"slug": cat.slug},
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(cat)
    return serialize_category(cat, 0)


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: UUID,
    body: CategoryUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CategoryOut:
    cat = db.get(Category, category_id)
    if cat is None:
        raise HTTPException(status_code=404, detail="Category not found.")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    count = db.query(func.count(DocumentCategory.document_id)).filter(DocumentCategory.category_id == cat.id).scalar() or 0
    return serialize_category(cat, int(count))


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: UUID,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    cat = db.get(Category, category_id)
    if cat is None:
        raise HTTPException(status_code=404, detail="Category not found.")
    db.delete(cat)
    db.commit()
    return Response(status_code=204)


# ─── Court Case Management ───────────────────────────────────────────────────


@router.post("/cases", response_model=CaseDetailOut, status_code=201)
def create_case(
    body: CaseCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CaseDetailOut:
    if db.query(CourtCase).filter(CourtCase.case_number == body.case_number.strip()).one_or_none():
        raise HTTPException(status_code=409, detail="A court case with this case number already exists.")
    refs = body.references
    anonymize = body.anonymize_personal_data
    data = body.model_dump(exclude={"references", "anonymize_personal_data"})
    data["case_number"] = data["case_number"].strip()
    redactions = 0
    if anonymize:
        for field in ("case_title", "summary", "judgment_text"):
            cleaned_val, n = anonymize_case_text(data.get(field))
            data[field] = cleaned_val
            redactions += n
    case = CourtCase(**data, created_by=admin.id, is_demo=False)
    db.add(case)
    db.flush()
    for ref in refs:
        if db.get(LegalDocument, ref.document_id) is None:
            raise HTTPException(status_code=404, detail=f"Referenced document {ref.document_id} not found.")
        db.add(
            CaseReference(
                case_id=case.id,
                document_id=ref.document_id,
                article_number=ref.article_number,
                notes=ref.notes,
            )
        )
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.case_create",
        resource_type="case",
        resource_id=case.id,
        details={"case_number": case.case_number, "pii_redactions": redactions},
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(case)
    return serialize_case_detail(case)


@router.patch("/cases/{case_id}", response_model=CaseOut)
def update_case(
    case_id: UUID,
    body: CaseUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CaseOut:
    case = db.get(CourtCase, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Court case not found.")
    updates = body.model_dump(exclude_unset=True)
    anonymize = updates.pop("anonymize_personal_data", True)
    if anonymize:
        for field in ("case_title", "summary", "judgment_text"):
            if field in updates and updates[field]:
                updates[field], _ = anonymize_case_text(updates[field])
    for k, v in updates.items():
        setattr(case, k, v)
    case.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.case_update",
        resource_type="case",
        resource_id=case.id,
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(case)
    return serialize_case(case)


@router.delete("/cases/{case_id}", status_code=204)
def delete_case(
    case_id: UUID,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    case = db.get(CourtCase, case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Court case not found.")
    db.delete(case)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.case_delete",
        resource_type="case",
        resource_id=case_id,
        ip_address=client_ip(request),
    )
    db.commit()
    return Response(status_code=204)


# ─── Audit Logs & Config ─────────────────────────────────────────────────────


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=300),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AuditLogOut]:
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    actor_ids = {l.actor_user_id for l in logs if l.actor_user_id is not None}
    email_map = {}
    if actor_ids:
        email_map = dict(db.query(User.id, User.email).filter(User.id.in_(actor_ids)).all())
    return [serialize_audit(l, actor_email=email_map.get(l.actor_user_id)) for l in logs]


@router.get("/config", response_model=SystemConfigResponse)
def system_config(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SystemConfigResponse:
    settings = get_settings()
    try:
        db.execute(func.now())
        db_status = "ok"
    except Exception:
        db_status = "unavailable"
    return SystemConfigResponse(
        environment=settings.environment,
        embedding_backend=settings.embedding_backend,
        embedding_model=current_embedding_identity(),
        asr_backend=settings.asr_backend,
        ocr_engine=settings.ocr_engine,
        ocr_languages=settings.ocr_languages,
        ocr_low_confidence_threshold=settings.ocr_low_confidence_threshold,
        reranker_enabled=settings.reranker_enabled,
        email_verification_required=settings.email_verification_required,
        database_status=db_status,
        redis_status=redis_status(),
        backup_dir=settings.backup_dir,
    )


# ─── Admin Plans, Subscriptions, Payments & Organizations ────────────────────


@router.get("/plans", response_model=list[PlanOut])
def admin_list_plans(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[PlanOut]:
    ensure_default_plans(db)
    rows = db.query(Plan).order_by(Plan.tier_rank.asc()).all()
    return [serialize_plan(p) for p in rows]


@router.patch("/plans/{plan_id}", response_model=PlanOut)
def admin_update_plan(
    plan_id: UUID,
    body: PlanUpdateRequest,
    request: Request,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
) -> PlanOut:
    plan = db.get(Plan, plan_id)
    if plan is None:
        raise HTTPException(status_code=404, detail="Plan not found.")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k == "features_json" and isinstance(v, dict):
            merged = dict(plan.features_json or {})
            merged.update(v)
            plan.features_json = merged
        else:
            setattr(plan, k, v)
    plan.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.plan_update",
        resource_type="plan",
        resource_id=plan.id,
        details=data,
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(plan)
    return serialize_plan(plan)


@router.get("/subscriptions", response_model=list[SubscriptionOut])
def admin_list_subscriptions(
    status: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[SubscriptionOut]:
    q = db.query(Subscription)
    if status:
        q = q.filter(Subscription.status == status)
    rows = q.order_by(Subscription.created_at.desc()).limit(limit).all()
    return [serialize_subscription(s) for s in rows]


@router.patch("/subscriptions/{subscription_id}", response_model=SubscriptionOut)
def admin_update_subscription(
    subscription_id: UUID,
    body: AdminSubscriptionUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SubscriptionOut:
    sub = db.get(Subscription, subscription_id)
    if sub is None:
        raise HTTPException(status_code=404, detail="Subscription not found.")
    if body.plan_code is not None and sub.user_id is not None:
        plan = db.query(Plan).filter(Plan.code == body.plan_code).one_or_none()
        if plan is None:
            raise HTTPException(status_code=404, detail="Plan not found.")
        target_user = db.get(User, sub.user_id)
        if target_user is not None:
            sub, _ = activate_plan_for_user(
                db,
                user=target_user,
                plan=plan,
                billing_cycle=body.billing_cycle or sub.billing_cycle,
                currency=sub.currency,
                actor_id=admin.id,
                reason="admin.subscription_updated",
            )
    if body.status is not None:
        sub.status = body.status
    if body.billing_cycle is not None:
        sub.billing_cycle = body.billing_cycle
    if body.extend_days is not None:
        from datetime import timedelta
        base = sub.current_period_end or datetime.now(timezone.utc)
        sub.current_period_end = base + timedelta(days=body.extend_days)
    sub.updated_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        actor_user_id=admin.id,
        action="admin.subscription_update",
        resource_type="subscription",
        resource_id=sub.id,
        details=body.model_dump(exclude_none=True),
        ip_address=client_ip(request),
    )
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)


@router.get("/payments", response_model=list[PaymentOut])
def admin_list_payments(
    status: str | None = None,
    provider: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[PaymentOut]:
    q = db.query(Payment)
    if status:
        q = q.filter(Payment.status == status)
    if provider:
        q = q.filter(Payment.provider == provider)
    rows = q.order_by(Payment.created_at.desc()).limit(limit).all()
    return [serialize_payment(p) for p in rows]


@router.patch("/payments/{payment_id}", response_model=PaymentOut)
def admin_update_payment(
    payment_id: UUID,
    body: AdminPaymentUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payment = db.get(Payment, payment_id)
    if payment is None:
        raise HTTPException(status_code=404, detail="Payment not found.")
    if body.admin_notes is not None:
        payment.admin_notes = body.admin_notes
    if body.status == "paid":
        complete_verified_payment(
            db,
            payment,
            provider_ref=payment.provider_ref or f"ADMIN-{payment.tx_ref}",
            actor_user_id=admin.id,
            source="admin_approval",
        )
    else:
        payment.status = body.status
        payment.updated_at = datetime.now(timezone.utc)
        record_audit_log(
            db,
            actor_user_id=admin.id,
            action="admin.payment_update",
            resource_type="payment",
            resource_id=payment.id,
            details=body.model_dump(exclude_none=True),
            ip_address=client_ip(request),
        )
        db.commit()
    db.refresh(payment)
    return serialize_payment(payment)


@router.get("/organizations", response_model=list[OrganizationOut])
def admin_list_organizations(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[OrganizationOut]:
    orgs = db.query(Organization).order_by(Organization.created_at.desc()).limit(100).all()
    out: list[OrganizationOut] = []
    for org in orgs:
        priv = (
            db.query(LegalDocument)
            .filter(LegalDocument.organization_id == org.id, LegalDocument.is_archived.is_(False))
            .count()
        )
        out.append(serialize_organization(org, private_docs_count=priv))
    return out


@router.get("/usage", response_model=list[AdminUsageOverviewItem])
def admin_usage_overview(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[AdminUsageOverviewItem]:
    rows = (
        db.query(UsageRecord.feature, func.coalesce(func.sum(UsageRecord.quantity), 0))
        .filter(UsageRecord.period_key == current_period_key())
        .group_by(UsageRecord.feature)
        .order_by(UsageRecord.feature.asc())
        .all()
    )
    return [AdminUsageOverviewItem(feature=str(f), total_quantity=int(q)) for f, q in rows]
