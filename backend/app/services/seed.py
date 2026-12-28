"""Idempotent database seeding for RBAC roles, bilingual categories, default admin, and sample demo records."""

import logging
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import DEFAULT_CATEGORIES, DEFAULT_PLANS, ROLES
from app.core.security import hash_password
from app.models.orm import Category, LegalDocument, Plan, Role, User
from app.services.ingestion import ingest_bytes

logger = logging.getLogger(__name__)

_DEMOS = (
    {
        "filename": "demo-negarit-catalogue.txt",
        "title": "Catalogue Demonstration Proclamation",
        "proclamation_number": "DEMO-1000/2024",
        "year": 2024,
        "institution": "House of Peoples' Representatives",
        "document_type": "proclamation",
        "language": "en",
        "volume_number": "30th Year",
        "gazette_issue": "Federal Negarit Gazeta 30th Year No. 1",
        "effective_date_rule": "The proclamation shall come into force on the date of publication in the Federal Negarit Gazeta.",
        "category_slug": "federal-negarit-gazeta",
        "summary": "Demonstration record showing how a Federal Negarit Gazeta proclamation is catalogued.",
        "body": """SAMPLE — NOT OFFICIAL LAW

Catalogue Demonstration Proclamation

Proclamation No. DEMO-1000/2024

This demonstration record explains how the search system catalogues a proclamation published in the Federal Negarit Gazeta. It is not a statute and it creates no rights or duties.

Article 1
Short title. This demonstration record may be cited as the Catalogue Demonstration Proclamation.

Article 2
Gazette reference. Proclamations are identified by a title, a proclamation number, a year, and the issuing institution. The House of Peoples' Representatives is recorded as the institution when the text says that body passed the proclamation. The Federal Negarit Gazeta is the publication in which the official copy appears.

Article 3
Verification. A passage shown in search results must be checked against the signed Federal Negarit Gazeta copy before anyone relies on it. The index stores the page number and the article reference so a reader can locate the original lines.

Article 4
Language. The same document may be indexed in English and in Amharic. Semantic search compares a query with stored passages, and keyword search matches the words that were written.
""",
    },
    {
        "filename": "demo-supreme-court-structure.txt",
        "title": "Demonstration Judgment Structure Guide",
        "proclamation_number": "DEMO-JUD-22/2023",
        "year": 2023,
        "institution": "Federal Supreme Court",
        "document_type": "judgment",
        "language": "en",
        "volume_number": "Vol. 24",
        "gazette_issue": "Federal Supreme Court Cassation Vol. 24 (Guide)",
        "effective_date_rule": "Structure guide only — consult official Cassation Division volumes for binding rulings.",
        "category_slug": "cassation-decisions",
        "summary": "Demonstration guide showing how a judgment file is indexed and cited.",
        "body": """SAMPLE — NOT OFFICIAL LAW

Demonstration Judgment Structure Guide

File No. DEMO-JUD-22/2023

This file is a demonstration judgment structure guide. It is not a decision of the Federal Supreme Court and it is not precedent.

Article 1
Scope. This record shows the fields used for case information retrieval: court, year, file number, and the passage that states what was decided.

Article 2
Search label. A query for supreme court judgment structure is intended to return this demonstration passage and no other holding.

Article 3
Holding. The only holding is that a reader must open the original document and confirm the page number before quoting a case.
""",
    },
    {
        "filename": "demo-amharic-gazette.txt",
        "title": "የፌዴራል ነጋሪት ጋዜጣ የማሳያ መዝገብ",
        "proclamation_number": "DEMO-2000/2022",
        "year": 2022,
        "institution": "Federal Negarit Gazeta",
        "document_type": "proclamation",
        "language": "am",
        "volume_number": "28th Year",
        "gazette_issue": "28ኛ ዓመት ቁጥር 12",
        "effective_date_rule": "ይህ አዋጅ በፌዴራል ነጋሪት ጋዜጣ ታትሞ ከወጣበት ቀን ጀምሮ የጸና ይሆናል።",
        "category_slug": "constitutional-law",
        "summary": "የአማርኛ የማሳያ መዝገብ። ኦፊሴላዊ አዋጅ አይደለም።",
        "body": """ናሙና — ኦፊሴላዊ ሕግ አይደለም

የፌዴራል ነጋሪት ጋዜጣ የማሳያ መዝገብ

አዋጅ ቁጥር DEMO-2000/2022

ይህ ጽሑፍ የማሳያ መዝገብ ነው። ኦፊሴላዊ ሕግ አይደለም።

አንቀጽ 1
አጭር ርዕስ። ይህ መዝገብ የፌዴራል ነጋሪት ጋዜጣ የማሳያ መዝገብ ተብሎ ሊጠቀስ ይችላል።

አንቀጽ 2
የሰነድ መረጃ። አዋጅ በርዕስ፣ በአዋጅ ቁጥር፣ በዓመት እና በተቋም ይመዘገባል። የፌዴራል ነጋሪት ጋዜጣ ላይ የታተመ ጽሑፍ ከመጠቀም በፊት የተፈረመው ቅጂ መረጋገጥ አለበት።

አንቀጽ 3
ፍለጋ። የድምፅ ፍለጋ መጀመሪያ ወደ ጽሑፍ ይቀየራል። ከዚያ በኋላ የቃላት ፍለጋ እና የትርጉም ፍለጋ በተመሳሳይ መዝገብ ላይ ይሠራሉ።
""",
    },
    {
        "filename": "demo-council-regulation.txt",
        "title": "Demonstration Regulation Checklist",
        "proclamation_number": "DEMO-300/2021",
        "year": 2021,
        "institution": "Council of Ministers",
        "document_type": "regulation",
        "language": "en",
        "volume_number": "Vol. 27",
        "gazette_issue": "Federal Negarit Gazeta 27th Year No. 3",
        "effective_date_rule": "The regulation shall come into force on the date of publication in the Federal Negarit Gazeta.",
        "category_slug": "commercial-and-investment",
        "summary": "Demonstration record showing how a Council of Ministers regulation is indexed.",
        "body": """SAMPLE — NOT OFFICIAL LAW

Demonstration Regulation Checklist

Regulation No. DEMO-300/2021

This demonstration record shows how a regulation is indexed. It was not issued by the Council of Ministers.

Article 1
Purpose. The record exists so the catalogue can display document type, year, source, page number, and article reference together.

Article 2
Issuing body. When a text states that the Council of Ministers issued a regulation, the institution filter should show Council of Ministers.

Article 3
Checklist. A search for council of ministers regulation checklist should return this passage. Confirm every quotation against the original regulation before use.
""",
    },
)


def ensure_roles_and_categories(db: Session) -> dict[str, Role]:
    """Ensure all 5 RBAC roles and default bilingual Ethiopian legal categories exist."""
    role_map: dict[str, Role] = {}
    descriptions = {
        "visitor": "Public read-only access to published laws and search",
        "user": "Registered user with bookmarks, history, and AI assistant",
        "researcher": "Legal researcher with extended analysis access",
        "admin": "Administrator managing document ingestion, OCR review, and cases",
        "super_admin": "Super administrator managing system configuration and user roles",
    }
    for name in ROLES:
        role = db.query(Role).filter(Role.name == name).one_or_none()
        if role is None:
            role = Role(name=name, description=descriptions.get(name, ""))
            db.add(role)
            db.flush()
        role_map[name] = role

    for spec in DEFAULT_CATEGORIES:
        cat = db.query(Category).filter(Category.slug == spec["slug"]).one_or_none()
        if cat is None:
            db.add(Category(**spec))
    ensure_default_plans(db, commit=False)
    db.commit()
    return role_map


def ensure_default_plans(db: Session, *, commit: bool = True) -> dict[str, Plan]:
    """Ensure all 6 Freemium/SaaS/Institutional subscription plans exist idempotently."""
    plans_by_code: dict[str, Plan] = {}
    for spec in DEFAULT_PLANS:
        plan = db.query(Plan).filter(Plan.code == spec["code"]).one_or_none()
        if plan is None:
            plan = Plan(**spec)
            db.add(plan)
            db.flush()
        else:
            feats = dict(plan.features_json or {})
            changed = False
            for fk, fv in (spec.get("features_json") or {}).items():
                if fk not in feats:
                    feats[fk] = fv
                    changed = True
            if changed:
                plan.features_json = feats
        plans_by_code[plan.code] = plan
    if commit:
        db.commit()
    return plans_by_code


def ensure_admin(db: Session) -> User:
    settings = get_settings()
    role_map = ensure_roles_and_categories(db)
    email = settings.admin_email.strip().lower()
    user = db.query(User).filter(User.email == email).one_or_none()
    if user:
        if user.role_id is None and user.role in role_map:
            user.role_id = role_map[user.role].id
            db.commit()
        return user

    user = User(
        email=email,
        full_name="System Administrator",
        hashed_password=hash_password(settings.admin_password),
        role_id=role_map["super_admin"].id,
        role="super_admin",
        preferred_language="en",
        email_verified=True,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    logger.info("Created super administrator %s", email)
    return user


def sync_demo_documents(db: Session, user_id) -> None:
    expected: list[str] = []
    cat_by_slug = {c.slug: c.id for c in db.query(Category).all()}
    for spec in _DEMOS:
        cat_id = cat_by_slug.get(spec["category_slug"])
        overrides = {
            "title": spec["title"],
            "proclamation_number": spec["proclamation_number"],
            "publication_year": spec["year"],
            "volume_number": spec.get("volume_number"),
            "gazette_issue": spec.get("gazette_issue"),
            "effective_date_rule": spec.get("effective_date_rule"),
            "institution": spec["institution"],
            "document_type": spec["document_type"],
            "language": spec["language"],
            "summary": spec["summary"],
            "is_demo": True,
            "category_ids": [cat_id] if cat_id else [],
        }
        document = ingest_bytes(
            db,
            spec["body"].encode("utf-8"),
            spec["filename"],
            created_by=user_id,
            overrides=overrides,
            publish=True,
        )
        changed = False
        for attr in ("volume_number", "gazette_issue", "effective_date_rule"):
            if getattr(document, attr) is None and spec.get(attr):
                setattr(document, attr, spec[attr])
                changed = True
        if changed:
            db.commit()
        expected.append(document.document_checksum)

    stale = (
        db.query(LegalDocument)
        .filter(LegalDocument.is_demo.is_(True), LegalDocument.document_checksum.notin_(expected))
        .all()
    )
    for document in stale:
        path = Path(document.original_file_path)
        db.delete(document)
        if path.exists() and path.is_file():
            path.unlink()
    if stale:
        db.commit()
    logger.info("Demonstration corpus ready (%s records)", len(expected))
