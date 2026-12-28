"""ORM-to-Pydantic serialization helpers ensuring consistent API responses."""

from app.models.orm import (
    AuditLog,
    Bookmark,
    CaseReference,
    Category,
    CourtCase,
    DocumentChunk,
    LegalDocument,
    Organization,
    OrganizationMember,
    Payment,
    Plan,
    ProcessingJob,
    Subscription,
)
from app.models.schemas import (
    AuditLogOut,
    BookmarkOut,
    CaseDetailOut,
    CaseOut,
    CaseReferenceOut,
    CategoryOut,
    ChunkOut,
    DocumentOut,
    OrganizationMemberOut,
    OrganizationOut,
    PaymentOut,
    PlanOut,
    ProcessingJobOut,
    SimilarCaseComparisonOut,
    SubscriptionOut,
)


def serialize_category(cat: Category, document_count: int = 0) -> CategoryOut:
    return CategoryOut(
        id=cat.id,
        slug=cat.slug,
        name_en=cat.name_en,
        name_am=cat.name_am,
        description_en=cat.description_en,
        description_am=cat.description_am,
        icon=cat.icon,
        document_count=document_count,
    )


def serialize_document(doc: LegalDocument) -> DocumentOut:
    categories = [serialize_category(link.category) for link in (doc.category_links or []) if link.category is not None]
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        proclamation_number=doc.proclamation_number,
        year=doc.publication_year,
        publication_year=doc.publication_year,
        volume_number=doc.volume_number,
        gazette_issue=doc.gazette_issue,
        institution=doc.institution,
        document_type=doc.document_type,
        language=doc.language,
        publication_date=doc.publication_date,
        effective_date=doc.effective_date,
        effective_date_rule=doc.effective_date_rule,
        amendment_status=doc.amendment_status,
        repeal_status=doc.repeal_status,
        source_url=doc.source_url,
        verification_status=doc.verification_status,
        processing_status=doc.processing_status,
        status=doc.processing_status,
        source_filename=doc.source_filename,
        page_count=doc.page_count,
        ocr_confidence=doc.ocr_confidence,
        extraction_method=doc.extraction_method,
        error_message=doc.error_message,
        notice=doc.notice,
        summary=doc.summary,
        is_demo=doc.is_demo,
        is_archived=doc.is_archived,
        access_count=doc.access_count,
        organization_id=doc.organization_id,
        visibility=getattr(doc, "visibility", "public") or "public",
        content_hash=doc.document_checksum,
        document_checksum=doc.document_checksum,
        categories=categories,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


def serialize_chunk(chunk: DocumentChunk) -> ChunkOut:
    return ChunkOut(
        id=chunk.id,
        chunk_index=chunk.chunk_index,
        content=chunk.content,
        page_number=chunk.page_number,
        article_number=chunk.article_number,
        article_ref=chunk.article_number,
        section_title=chunk.section_title,
        language=chunk.language,
        ocr_confidence=chunk.ocr_confidence,
        extraction_method=chunk.extraction_method,
        source_reference=chunk.source_reference,
    )


def serialize_job(job: ProcessingJob, document_title: str | None = None) -> ProcessingJobOut:
    title = document_title
    if title is None and getattr(job, "document", None) is not None:
        title = job.document.title
    return ProcessingJobOut(
        id=job.id,
        document_id=job.document_id,
        document_title=title,
        job_type=job.job_type,
        status=job.status,
        progress_percent=job.progress_percent,
        pages_total=job.pages_total,
        pages_processed=job.pages_processed,
        ocr_pages_count=job.ocr_pages_count,
        avg_ocr_confidence=job.avg_ocr_confidence,
        error_message=job.error_message,
        started_at=job.started_at,
        completed_at=job.completed_at,
        created_at=job.created_at,
    )


def serialize_case(case: CourtCase) -> CaseOut:
    return CaseOut(
        id=case.id,
        court_name=case.court_name,
        court_level=case.court_level,
        volume_number=case.volume_number,
        case_number=case.case_number,
        decision_date=case.decision_date,
        case_title=case.case_title,
        subject=case.subject,
        category_id=case.category_id,
        category_name=case.category.name_en if case.category else None,
        language=case.language,
        summary=case.summary,
        judgment_document_id=case.judgment_document_id,
        source_url=case.source_url,
        verification_status=case.verification_status,
        is_demo=case.is_demo,
        created_at=case.created_at,
    )


def serialize_case_detail(
    case: CourtCase,
    related_cases: list[CourtCase] | None = None,
    similar_comparisons: list[dict] | None = None,
) -> CaseDetailOut:
    base = serialize_case(case).model_dump()
    refs = [
        CaseReferenceOut(
            id=ref.id,
            document_id=ref.document_id,
            document_title=ref.document.title if ref.document else "",
            proclamation_number=ref.document.proclamation_number if ref.document else None,
            article_number=ref.article_number,
            notes=ref.notes,
        )
        for ref in (case.references or [])
    ]
    comps = [
        SimilarCaseComparisonOut(
            case=serialize_case(item["case"]),
            similarity_score=item["similarity_score"],
            similarities=item["similarities"],
            differences=item["differences"],
        )
        for item in (similar_comparisons or [])
    ]
    return CaseDetailOut(
        **base,
        judgment_text=case.judgment_text,
        references=refs,
        related_cases=[serialize_case(item) for item in (related_cases or [])],
        similar_comparisons=comps,
    )


def serialize_bookmark(bookmark: Bookmark) -> BookmarkOut:
    return BookmarkOut(
        id=bookmark.id,
        document_id=bookmark.document_id,
        case_id=bookmark.case_id,
        notes=bookmark.notes,
        created_at=bookmark.created_at,
        document=serialize_document(bookmark.document) if bookmark.document else None,
        court_case=serialize_case(bookmark.court_case) if bookmark.court_case else None,
    )


def serialize_audit(log: AuditLog, actor_email: str | None = None) -> AuditLogOut:
    return AuditLogOut(
        id=log.id,
        actor_user_id=log.actor_user_id,
        actor_email=actor_email,
        action=log.action,
        resource_type=log.resource_type,
        resource_id=log.resource_id,
        details_json=log.details_json or {},
        ip_address=log.ip_address,
        created_at=log.created_at,
    )


def serialize_plan(plan: Plan) -> PlanOut:
    return PlanOut.model_validate(plan)


def serialize_subscription(sub: Subscription) -> SubscriptionOut:
    return SubscriptionOut(
        id=sub.id,
        user_id=sub.user_id,
        user_email=sub.user.email if getattr(sub, "user", None) else None,
        organization_id=sub.organization_id,
        organization_name=sub.organization.name if getattr(sub, "organization", None) else None,
        plan=serialize_plan(sub.plan),
        status=sub.status,
        billing_cycle=sub.billing_cycle,
        currency=sub.currency,
        auto_renew=sub.auto_renew,
        current_period_start=sub.current_period_start,
        current_period_end=sub.current_period_end,
        cancel_at_period_end=sub.cancel_at_period_end,
        created_at=sub.created_at,
    )


def serialize_payment(payment: Payment) -> PaymentOut:
    return PaymentOut(
        id=payment.id,
        subscription_id=payment.subscription_id,
        user_id=payment.user_id,
        user_email=payment.user.email if getattr(payment, "user", None) else None,
        organization_id=payment.organization_id,
        plan_code=payment.plan.code if getattr(payment, "plan", None) else "",
        plan_name=payment.plan.name_en if getattr(payment, "plan", None) else "",
        provider=payment.provider,
        tx_ref=payment.tx_ref,
        provider_ref=payment.provider_ref,
        amount=float(payment.amount),
        currency=payment.currency,
        billing_cycle=payment.billing_cycle,
        status=payment.status,
        checkout_url=payment.checkout_url,
        phone_number=payment.phone_number,
        verified_at=payment.verified_at,
        admin_notes=payment.admin_notes,
        created_at=payment.created_at,
    )


def serialize_org_member(member: OrganizationMember) -> OrganizationMemberOut:
    return OrganizationMemberOut(
        id=member.id,
        organization_id=member.organization_id,
        user_id=member.user_id,
        user_email=member.user.email if getattr(member, "user", None) else "",
        full_name=member.user.full_name if getattr(member, "user", None) else "",
        member_role=member.member_role,
        status=member.status,
        joined_at=member.joined_at,
    )


def serialize_organization(org: Organization, *, private_docs_count: int = 0) -> OrganizationOut:
    active_members = [serialize_org_member(m) for m in (org.members or [])]
    return OrganizationOut(
        id=org.id,
        name=org.name,
        slug=org.slug,
        org_type=org.org_type,
        owner_user_id=org.owner_user_id,
        license_domain=org.license_domain,
        seat_limit=org.seat_limit,
        used_seats=len([m for m in (org.members or []) if m.status == "active"]),
        is_active=org.is_active,
        private_documents_count=private_docs_count,
        created_at=org.created_at,
        members=active_members,
    )
