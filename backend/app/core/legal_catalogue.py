"""Authoritative reference registry for Ethiopian 7 Codes, Federal Negarit Gazeta laws, and Cassation volumes.

Important integrity rule:
This module stores only verified official statutory citations, proclamation numbers,
Federal Negarit Gazeta volume/issue identifiers, statutory commencement clauses, and
Cassation volume references — NEVER fabricated article text or synthetic court rulings.
Full statutory provisions and judgments appear in search results only when uploaded
and verified into PostgreSQL.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

COMMENCEMENT_CLAUSE_EN = (
    "The proclamation shall come into force on the date of publication in the Federal Negarit Gazeta."
)
COMMENCEMENT_CLAUSE_AM = (
    "ይህ አዋጅ በፌዴራል ነጋሪት ጋዜጣ ታትሞ ከወጣበት ቀን ጀምሮ የጸና ይሆናል።"
)


@dataclass(frozen=True)
class CatalogueEntry:
    id: str
    section: str  # "codes" | "negarit_gazeta" | "cassation"
    title_en: str
    title_am: str
    document_type: str
    proclamation_number: str | None
    publication_year: int | None
    volume_number: str
    gazette_issue: str | None
    institution: str
    category_slug: str
    effective_clause: str
    summary: str
    keywords: tuple[str, ...] = ()

    def to_dict(self, *, indexed: bool = False) -> dict:
        return {
            "id": self.id,
            "section": self.section,
            "title_en": self.title_en,
            "title_am": self.title_am,
            "document_type": self.document_type,
            "proclamation_number": self.proclamation_number,
            "publication_year": self.publication_year,
            "volume_number": self.volume_number,
            "gazette_issue": self.gazette_issue,
            "institution": self.institution,
            "category_slug": self.category_slug,
            "effective_clause": self.effective_clause,
            "summary": self.summary,
            "indexed": indexed,
        }


ETHIOPIAN_SEVEN_CODES: tuple[CatalogueEntry, ...] = (
    CatalogueEntry(
        id="code-civil",
        section="codes",
        title_en="Civil Code of the Empire of Ethiopia",
        title_am="የኢትዮጵያ የፍትሐ ብሔር ሕግ",
        document_type="laws",
        proclamation_number="165/1960",
        publication_year=1960,
        volume_number="Vol. 19 No. 2 (Books I-V)",
        gazette_issue="Negarit Gazeta 19th Year No. 2",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause="Came into force on 11 September 1960 upon publication in the Negarit Gazeta.",
        summary="Foundational codification governing persons, family/succession baseline, property, obligations, contracts, and extra-contractual liability.",
        keywords=("civil code", "ፍትሐ ብሔር", "contract", "property", "tort", "165/1960"),
    ),
    CatalogueEntry(
        id="code-commercial",
        section="codes",
        title_en="Commercial Code of the Federal Democratic Republic of Ethiopia",
        title_am="የኢትዮጵያ የንግድ ሕግ",
        document_type="laws",
        proclamation_number="1243/2021",
        publication_year=2021,
        volume_number="Vol. 27 No. 23",
        gazette_issue="Federal Negarit Gazeta 27th Year No. 23",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Modernized Commercial Code (revising Proclamation No. 166/1960) governing traders, business organizations, shares, and insolvency.",
        keywords=("commercial code", "commertial code", "ንግድ ሕግ", "company", "business", "1243/2021", "166/1960"),
    ),
    CatalogueEntry(
        id="code-criminal",
        section="codes",
        title_en="Criminal Code of the Federal Democratic Republic of Ethiopia",
        title_am="የኢ.ፌ.ዲ.ሪ. የወንጀል ሕግ",
        document_type="laws",
        proclamation_number="414/2004",
        publication_year=2004,
        volume_number="Proc. 414/2004 (Books I-IX)",
        gazette_issue="Federal Negarit Gazeta (Extraordinary)",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause="Entered into force on 9 May 2005 pursuant to Proclamation No. 414/2004.",
        summary="Substantive criminal law governing criminal responsibility, sentencing, offences against the state, persons, and property.",
        keywords=("criminal code", "penal code", "ወንጀል ሕግ", "offence", "414/2004"),
    ),
    CatalogueEntry(
        id="code-family",
        section="codes",
        title_en="Revised Family Code",
        title_am="የተሻሻለው የቤተሰብ ሕግ",
        document_type="laws",
        proclamation_number="213/2000",
        publication_year=2000,
        volume_number="Extraordinary Issue No. 1",
        gazette_issue="Federal Negarit Gazeta Extra Ordinary Issue No. 1/2000",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Federal statutory code governing marriage, pecuniary relations, divorce, filiation, adoption, and maintenance.",
        keywords=("family code", "revised family code", "ቤተሰብ ሕግ", "marriage", "divorce", "213/2000"),
    ),
    CatalogueEntry(
        id="code-maritime",
        section="codes",
        title_en="Maritime Code of the Empire of Ethiopia",
        title_am="የኢትዮጵያ የባሕር ሕግ",
        document_type="laws",
        proclamation_number="164/1960",
        publication_year=1960,
        volume_number="Vol. 19 No. 1",
        gazette_issue="Negarit Gazeta 19th Year No. 1",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause="Published in Negarit Gazeta 19th Year No. 1 (1960).",
        summary="Statutory code regulating vessels, registration, carriage of goods by sea, marine insurance, collisions, and maritime liens.",
        keywords=("maritime code", "maritaim", "maritime", "የባሕር ሕግ", "shipping", "164/1960"),
    ),
    CatalogueEntry(
        id="code-civil-procedure",
        section="codes",
        title_en="Civil Procedure Code of Ethiopia",
        title_am="የፍትሐ ብሔር ሥነ-ሥርዓት ሕግ",
        document_type="laws",
        proclamation_number="Decree 52/1965",
        publication_year=1965,
        volume_number="Extraordinary Issue No. 3",
        gazette_issue="Negarit Gazeta Extraordinary Issue No. 3/1965",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause="Entered into force upon promulgation under Decree No. 52/1965.",
        summary="Code of civil litigation governing jurisdiction, pleadings, evidence, injunctions, execution, appeal, and cassation review.",
        keywords=("civil procedure", "prociguer", "ሥነ-ሥርዓት", "pleading", "jurisdiction", "52/1965"),
    ),
    CatalogueEntry(
        id="code-criminal-procedure",
        section="codes",
        title_en="Criminal Procedure Code of Ethiopia",
        title_am="የወንጀል ሥነ-ሥርዓት ሕግ",
        document_type="laws",
        proclamation_number="185/1961",
        publication_year=1961,
        volume_number="Extraordinary Issue No. 1",
        gazette_issue="Negarit Gazeta Extraordinary Issue No. 1/1961",
        institution="House of Peoples' Representatives",
        category_slug="ethiopian-codes",
        effective_clause="Promulgated as Proclamation No. 185 of 1961.",
        summary="Governs criminal investigation, arrest, bail, charge framing, trial procedure, sentencing, and appellate review.",
        keywords=("criminal procedure", "procigure", "ወንጀል ሥነ-ሥርዓት", "bail", "trial", "185/1961"),
    ),
)

FEDERAL_NEGARIT_GAZETA_LAWS: tuple[CatalogueEntry, ...] = (
    CatalogueEntry(
        id="fng-employment",
        section="negarit_gazeta",
        title_en="Labour (Employment) Proclamation",
        title_am="የአሠሪና ሠራተኛ ጉዳይ አዋጅ",
        document_type="proclamation",
        proclamation_number="1156/2019",
        publication_year=2019,
        volume_number="25th Year No. 89",
        gazette_issue="Federal Negarit Gazeta 25th Year No. 89",
        institution="Federal Negarit Gazeta",
        category_slug="labor-and-employment",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Regulates private-sector employment contracts, termination, severance, working hours, leave, occupational safety, and labour disputes.",
        keywords=("employment", "employeement", "labour", "labor", "worker", "1156/2019", "አሠሪና ሠራተኛ"),
    ),
    CatalogueEntry(
        id="fng-civil-service",
        section="negarit_gazeta",
        title_en="Federal Civil Servants Proclamation",
        title_am="የፌዴራል መንግሥት ሠራተኞች አዋጅ",
        document_type="proclamation",
        proclamation_number="1064/2017",
        publication_year=2017,
        volume_number="24th Year No. 12",
        gazette_issue="Federal Negarit Gazeta 24th Year No. 12",
        institution="Federal Negarit Gazeta",
        category_slug="civil-service-and-governance",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Governs recruitment, grading, promotion, discipline, leave, ethics, and administrative tribunal appeals of federal civil servants.",
        keywords=("civil service", "civil servants", "መንግሥት ሠራተኞች", "1064/2017"),
    ),
    CatalogueEntry(
        id="fng-cyber-law",
        section="negarit_gazeta",
        title_en="Electronic Signature (Cyber) Proclamation",
        title_am="የኤሌክትሮኒክ ፊርማ አዋጅ",
        document_type="proclamation",
        proclamation_number="1072/2018",
        publication_year=2018,
        volume_number="24th Year No. 25",
        gazette_issue="Federal Negarit Gazeta 24th Year No. 25",
        institution="Federal Negarit Gazeta",
        category_slug="cyber-and-computer-crime",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Establishes legal recognition of electronic messages, cryptographic digital signatures, and certification authorities.",
        keywords=("cyber law", "electronic signature", "digital", "cybersecurity", "1072/2018", "ሳይበር"),
    ),
    CatalogueEntry(
        id="fng-computer-crime",
        section="negarit_gazeta",
        title_en="Computer Crime Proclamation",
        title_am="የኮምፒውተር ወንጀል አዋጅ",
        document_type="proclamation",
        proclamation_number="958/2016",
        publication_year=2016,
        volume_number="22nd Year No. 83",
        gazette_issue="Federal Negarit Gazeta 22nd Year No. 83",
        institution="Federal Negarit Gazeta",
        category_slug="cyber-and-computer-crime",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Defines unauthorized computer access, system interference, computer-related fraud, forgery, and digital evidence procedures.",
        keywords=("computer crime", "cyber crime", "hacking", "958/2016", "ኮምፒውተር ወንጀል"),
    ),
    CatalogueEntry(
        id="fng-hate-speech",
        section="negarit_gazeta",
        title_en="Hate Speech and Disinformation Prevention and Suppression Proclamation",
        title_am="የጥላቻ ንግግርና የሐሰተኛ መረጃ ሥርጭትን ለመከላከልና ለመቆጣጠር የወጣ አዋጅ",
        document_type="proclamation",
        proclamation_number="1185/2020",
        publication_year=2020,
        volume_number="26th Year No. 26",
        gazette_issue="Federal Negarit Gazeta 26th Year No. 26",
        institution="Federal Negarit Gazeta",
        category_slug="public-safety-and-media",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Prohibits incitement of violence, hatred, discrimination, and harmful disinformation while specifying intermediary duties and exceptions.",
        keywords=("hate speech", "disinformation", "1185/2020", "የጥላቻ ንግግር"),
    ),
    CatalogueEntry(
        id="fng-terrorism",
        section="negarit_gazeta",
        title_en="Prevention and Suppression of Terrorism Crimes Proclamation",
        title_am="የሽብር ወንጀልን ለመከላከልና ለመቆጣጠር የወጣ አዋጅ",
        document_type="proclamation",
        proclamation_number="1176/2020",
        publication_year=2020,
        volume_number="26th Year No. 20",
        gazette_issue="Federal Negarit Gazeta 26th Year No. 20",
        institution="Federal Negarit Gazeta",
        category_slug="public-safety-and-media",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Reforms anti-terrorism offenses, due-process safeguards, proscription rules, and judicial oversight of special investigative techniques.",
        keywords=("terrorism", "anti-terrorism", "1176/2020", "የሽብር ወንጀል"),
    ),
    CatalogueEntry(
        id="fng-expropriation",
        section="negarit_gazeta",
        title_en="Expropriation of Landholdings for Public Purposes, Payments of Compensation and Resettlement Proclamation",
        title_am="ለሕዝብ ጥቅም ሲባል የመሬት ይዞታ የሚለቀቅበትን፣ ካሣ የሚከፈልበትንና ተነሺዎች መልሰው የሚቋቋሙበትን ሁኔታ ለመወሰን የወጣ አዋጅ",
        document_type="proclamation",
        proclamation_number="1161/2019",
        publication_year=2019,
        volume_number="25th Year No. 90",
        gazette_issue="Federal Negarit Gazeta 25th Year No. 90",
        institution="Federal Negarit Gazeta",
        category_slug="land-and-expropriation",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Governs public-purpose land expropriation procedures, valuation of improvements, displacement compensation, resettlement, and grievance appeals.",
        keywords=("expropriation", "compensation", "resettlement", "1161/2019", "መሬት ማስለቀቅ"),
    ),
    CatalogueEntry(
        id="fng-tax-law",
        section="negarit_gazeta",
        title_en="Federal Income Tax Proclamation (Tax Law)",
        title_am="የፌዴራል የገቢ ግብር አዋጅ",
        document_type="proclamation",
        proclamation_number="979/2016",
        publication_year=2016,
        volume_number="22nd Year No. 104",
        gazette_issue="Federal Negarit Gazeta 22nd Year No. 104",
        institution="Federal Negarit Gazeta",
        category_slug="tax-and-customs",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Establishes Schedules A-E income taxation (employment, rental, business, other income, and exempt income rules).",
        keywords=("tax law", "income tax", "979/2016", "ገቢ ግብር"),
    ),
    CatalogueEntry(
        id="fng-tax-assessment",
        section="negarit_gazeta",
        title_en="Federal Tax Administration Proclamation (Tax Assessment)",
        title_am="የፌዴራል የታክስ አስተዳደር አዋጅ",
        document_type="proclamation",
        proclamation_number="983/2016",
        publication_year=2016,
        volume_number="22nd Year No. 103",
        gazette_issue="Federal Negarit Gazeta 22nd Year No. 103",
        institution="Federal Negarit Gazeta",
        category_slug="tax-and-customs",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Governs tax returns, self-assessment, estimated/jeopardy tax assessment, audits, objections, Tax Appeal Commission review, and penalties.",
        keywords=("tax assessment", "tax administration", "appeal", "983/2016", "ታክስ አስተዳደር"),
    ),
    CatalogueEntry(
        id="fng-rural-land",
        section="negarit_gazeta",
        title_en="Federal Rural Land Administration and Land Use Proclamation",
        title_am="የፌዴራል ገጠር መሬት አስተዳደርና አጠቃቀም አዋጅ",
        document_type="proclamation",
        proclamation_number="456/2005",
        publication_year=2005,
        volume_number="11th Year No. 44",
        gazette_issue="Federal Negarit Gazeta 11th Year No. 44",
        institution="Federal Negarit Gazeta",
        category_slug="land-and-expropriation",
        effective_clause=COMMENCEMENT_CLAUSE_EN,
        summary="Establishes federal framework for rural land holding rights, certification, lease, inheritance restrictions, and land-use obligations.",
        keywords=("federal rural land", "rural land", "456/2005", "ገጠር መሬት"),
    ),
)

CASSATION_VOLUMES: tuple[CatalogueEntry, ...] = tuple(
    CatalogueEntry(
        id=f"cassation-vol-{vol}",
        section="cassation",
        title_en=f"Federal Supreme Court Cassation Decisions — Volume {vol}",
        title_am=f"የፌዴራል ጠቅላይ ፍርድ ቤት ሰበር ሰሚ ችሎት ውሳኔዎች — ቅጽ {vol}",
        document_type="judgment",
        proclamation_number=None,
        publication_year=None,
        volume_number=f"Vol. {vol}",
        gazette_issue=f"Cassation Collection Vol. {vol}",
        institution="Federal Supreme Court",
        category_slug="cassation-decisions",
        effective_clause="Binding on federal and regional courts under the Federal Courts Proclamation.",
        summary=f"Official volume slot for Federal Supreme Court Cassation Division decisions compiled in Volume {vol}.",
        keywords=("cassation", "dessition", "decision", "ሰበር", "ቅጽ", f"vol {vol}", f"volume {vol}"),
    )
    for vol in range(1, 27)
)

ALL_CATALOGUE_ENTRIES: tuple[CatalogueEntry, ...] = (
    ETHIOPIAN_SEVEN_CODES + FEDERAL_NEGARIT_GAZETA_LAWS + CASSATION_VOLUMES
)

_TYPO_MAP = {
    "commertial": "commercial",
    "maritaim": "maritime",
    "prociguer": "procedure",
    "procigure": "procedure",
    "employeement": "employment",
    "dessition": "decision",
    "retrival": "retrieval",
}


def normalize_volume_term(value: str | None) -> str | None:
    """Normalize 'Volume 24', 'Vol. 24', 'ቅጽ 24', or '24' cleanly for matching."""
    if not value:
        return None
    cleaned = " ".join(value.split()).strip()
    if not cleaned:
        return None
    m = re.search(r"^(?:vol\.?|volume|ቅጽ)\s*(\d+)$", cleaned, re.IGNORECASE)
    if m:
        return f"Vol. {m.group(1)}"
    return cleaned


def extract_volume_number_token(value: str | None) -> str | None:
    """Extract numeric or volume indicator when users type 'volume 24' or '25th Year'."""
    if not value:
        return None
    m = re.search(r"(?:vol\.?|volume|ቅጽ)\s*([0-9]+)", value, re.IGNORECASE)
    if m:
        return m.group(1)
    m2 = re.search(r"\b(\d+(?:st|nd|rd|th)\s+Year(?:\s+No\.?\s*\d+)?)\b", value, re.IGNORECASE)
    if m2:
        return m2.group(1)
    return None


def suggest_catalogue_entries(query: str, limit: int = 8) -> list[dict]:
    """Match user query (with common typo tolerance and Amharic support) against verified Ethiopian legal entries."""
    raw = " ".join((query or "").split()).strip()
    if len(raw) < 2:
        return []
    folded = raw.casefold()
    for bad, good in _TYPO_MAP.items():
        folded = folded.replace(bad, good)

    vol_tok = extract_volume_number_token(folded)
    tokens = [tok for tok in re.findall(r"[\w\u1200-\u137F]+", folded, flags=re.UNICODE) if len(tok) >= 2]

    scored: list[tuple[float, CatalogueEntry]] = []
    for entry in ALL_CATALOGUE_ENTRIES:
        haystack = " ".join(
            [
                entry.title_en,
                entry.title_am,
                entry.proclamation_number or "",
                entry.volume_number,
                entry.gazette_issue or "",
                entry.summary,
                *entry.keywords,
            ]
        ).casefold()

        score = 0.0
        if folded in entry.title_en.casefold() or folded in entry.title_am:
            score += 6.0
        if entry.proclamation_number and folded in entry.proclamation_number.casefold():
            score += 8.0
        if vol_tok and (
            vol_tok.casefold() in entry.volume_number.casefold()
            or re.search(rf"\b{re.escape(vol_tok)}\b", entry.volume_number)
        ):
            score += 5.5
        if entry.section == "cassation" and any(k in folded for k in ("cassation", "ሰበር", "vol", "volume", "ቅጽ", "case")):
            # Prefer recent/highlighted volumes if no specific number was given
            if vol_tok is None and entry.volume_number in {"Vol. 24", "Vol. 25", "Vol. 26"}:
                score += 1.5
            elif vol_tok is None:
                continue

        for tok in tokens:
            if tok in haystack:
                score += 1.5
            elif tok in (entry.proclamation_number or "").casefold():
                score += 3.0

        if score > 0:
            scored.append((score, entry))

    scored.sort(key=lambda pair: (-pair[0], pair[1].section, pair[1].title_en))
    return [entry.to_dict(indexed=False) for _, entry in scored[:limit]]
