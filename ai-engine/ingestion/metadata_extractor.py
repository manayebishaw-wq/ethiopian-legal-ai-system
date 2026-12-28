"""Automatic legal metadata extraction for Ethiopian proclamations, regulations, directives, and judgments."""

from __future__ import annotations

import re
from pathlib import Path

from ai_engine.ingestion.pdf_processor import detect_script_language

_NUMBER_PATTERNS = (
    re.compile(
        r"(?:Proclamation|Regulation|Directive)\s+No\.?\s*([A-Za-z0-9]+(?:\s*/\s*[A-Za-z0-9]+)?)",
        re.IGNORECASE,
    ),
    re.compile(r"አዋጅ\s+ቁጥር\s*([A-Za-z0-9]+(?:\s*/\s*[A-Za-z0-9]+)?)"),
    re.compile(r"ደንብ\s+ቁጥር\s*([A-Za-z0-9]+(?:\s*/\s*[A-Za-z0-9]+)?)"),
    re.compile(r"መመሪያ\s+ቁጥር\s*([A-Za-z0-9]+(?:\s*/\s*[A-Za-z0-9]+)?)"),
    re.compile(r"File\s+No\.?\s*([A-Za-z0-9./-]+)", re.IGNORECASE),
    re.compile(r"Case\s+No\.?\s*([A-Za-z0-9./-]+)", re.IGNORECASE),
)

_YEAR_RE = re.compile(r"\b(19[4-9]\d|20\d{2})\b")
_VOLUME_RE = re.compile(
    r"(?:(?:Federal\s+Negarit\s+Gazeta\s+)?(\d+(?:st|nd|rd|th)\s+Year\s+No\.?\s*\d+)|"
    r"\b(?:Volume|Vol\.?|ቅጽ)\s*([0-9A-Za-zIVX\-]+))",
    re.IGNORECASE,
)
_GAZETTE_RE = re.compile(
    r"((?:Federal\s+)?Negarit\s+Gazeta\s+\d+(?:st|nd|rd|th)\s+Year\s+No\.?\s*\d+(?:/\d+)?|"
    r"Federal\s+Negarit\s+Gazeta\s+Extra\s*Ordinary\s+Issue\s+No\.?\s*\d+(?:/\d+)?)",
    re.IGNORECASE,
)
_COMMENCEMENT_RE = re.compile(
    r"(This\s+Proclamation\s+shall\s+(?:come|enter)\s+into\s+force\s+on\s+the\s+date\s+of\s+publication\s+in\s+the\s+Federal\s+Negarit\s+Gazeta\.?|"
    r"The\s+proclamation\s+shall\s+come\s+into\s+force\s+on\s+the\s+date\s+of\s+publication\s+in\s+the\s+Federal\s+Negarit\s+Gazeta\.?|"
    r"ይህ\s+አዋጅ\s+በፌዴራል\s+ነጋሪት\s+ጋዜጣ\s+ታትሞ\s+ከወጣበት\s+ቀን\s+ጀምሮ\s+የጸና\s+ይሆናል።?)",
    re.IGNORECASE,
)

_INSTITUTIONS = (
    (
        "House of Peoples' Representatives",
        ("house of peoples", "ሕዝብ ተወካዮች", "ህዝብ ተወካዮች"),
    ),
    (
        "Council of Ministers",
        ("council of ministers", "ሚኒስትሮች ምክር ቤት"),
    ),
    (
        "Federal Supreme Court",
        ("federal supreme court", "ፌዴራል ጠቅላይ ፍርድ ቤት", "ጠቅላይ ፍርድ ቤት"),
    ),
    (
        "Federal Negarit Gazeta",
        ("negarit gazeta", "ነጋሪት ጋዜጣ"),
    ),
    (
        "Ministry of Justice",
        ("ministry of justice", "ፍትሕ ሚኒስቴር"),
    ),
)

# The catalogue the UI offers: constitution, proclamation, laws, regulation, case,
# judgment, other. "directive" stays accepted so older records keep working.
_ALLOWED_TYPES = (
    "constitution",
    "proclamation",
    "laws",
    "regulation",
    "case",
    "judgment",
    "directive",
    "other",
)


def extract_legal_metadata(text: str, filename: str) -> dict:
    """Extract document title, number, year, volume, gazette issue, commencement clause, institution, type, and language."""
    head = (text or "")[:6000]
    tail = (text or "")[-4000:]
    number = _find_number(head)
    year = _find_year(number, head)
    volume_number = _find_volume(f"{filename}\n{head}")
    gazette_issue = _find_gazette_issue(head)
    effective_rule = _find_effective_rule(f"{head}\n{tail}")
    return {
        "title": _find_title(text or "", filename),
        "proclamation_number": number,
        "year": year,
        "publication_year": year,
        "volume_number": volume_number,
        "gazette_issue": gazette_issue,
        "effective_date_rule": effective_rule,
        "institution": _find_institution(f"{filename}\n{head}"),
        "document_type": _find_document_type(f"{filename}\n{head}"),
        "language": detect_script_language(text or ""),
    }


def _find_volume(text: str) -> str | None:
    match = _VOLUME_RE.search(text or "")
    if not match:
        return None
    if match.group(1):
        return re.sub(r"\s+", " ", match.group(1)).strip()[:64]
    val = (match.group(2) or "").strip()
    return f"Vol. {val}"[:64] if val else None


def _find_gazette_issue(text: str) -> str | None:
    match = _GAZETTE_RE.search(text or "")
    return re.sub(r"\s+", " ", match.group(1)).strip()[:120] if match else None


def _find_effective_rule(text: str) -> str | None:
    match = _COMMENCEMENT_RE.search(text or "")
    if match:
        return re.sub(r"\s+", " ", match.group(1)).strip()[:500]
    return None


def _find_number(text: str) -> str | None:
    for pattern in _NUMBER_PATTERNS:
        match = pattern.search(text)
        if match:
            return re.sub(r"\s+", "", match.group(1))[:120]
    return None


def _find_year(number: str | None, text: str) -> int | None:
    if number and "/" in number:
        tail = number.rsplit("/", 1)[-1]
        if tail.isdigit() and 1940 <= int(tail) <= 2100:
            return int(tail)
    match = _YEAR_RE.search(text)
    if match:
        return int(match.group(1))
    return None


def _find_title(text: str, filename: str) -> str:
    for line in text.splitlines():
        cleaned = re.sub(r"\s+", " ", line).strip(" -–—")
        if len(cleaned) < 12 or len(cleaned) > 180:
            continue
        if re.search(r"^(?:proclamation|regulation|directive)\s+no\.?", cleaned, re.IGNORECASE):
            continue
        if cleaned.casefold().startswith("sample"):
            continue
        if cleaned.startswith("ናሙና"):
            continue
        return cleaned
    stem = Path(filename).stem.replace("_", " ").replace("-", " ")
    return stem[:180] or "Untitled legal document"


def _find_institution(text: str) -> str | None:
    folded = text.casefold()
    for name, needles in _INSTITUTIONS:
        if any(needle.casefold() in folded for needle in needles):
            return name
    return None


def _find_document_type(text: str) -> str:
    folded = text.casefold()
    checks = (
        ("constitution", ("constitution", "ሕገ መንግሥት", "ሕገ-መንግሥት")),
        ("judgment", ("judgment", "judgement", "cassation", "ፍርድ", "ሰበር")),
        ("case", ("court case", "case no", "case number", "የፍርድ ጉዳይ", "ጉዳይ ቁጥር")),
        ("directive", ("directive", "መመሪያ")),
        ("regulation", ("regulation", "ደንብ")),
        ("proclamation", ("proclamation", "አዋጅ")),
        ("laws", (
            "civil code", "commercial code", "criminal code", "family code", "revised family code",
            "maritime code", "civil procedure", "criminal procedure",
            "ፍትሐ ብሔር ሕግ", "የንግድ ሕግ", "የወንጀል ሕግ", "የቤተሰብ ሕግ", "የባሕር ሕግ", "ሥነ-ሥርዓት ሕግ",
        )),
    )
    for doc_type, needles in checks:
        if any(needle.casefold() in folded for needle in needles):
            return doc_type
    return "other"


def coerce_document_type(value: str | None) -> str | None:
    if value is None:
        return None
    lowered = value.strip().lower()
    if lowered not in _ALLOWED_TYPES:
        raise ValueError(f"document_type must be one of: {', '.join(_ALLOWED_TYPES)}")
    return lowered
