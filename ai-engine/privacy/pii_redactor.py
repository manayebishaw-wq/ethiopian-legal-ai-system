"""Privacy and personal data anonymization helpers under Ethiopian Personal Data Protection Proclamation No. 1321/2024."""

from __future__ import annotations

import re

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b")
_ETH_PHONE_RE = re.compile(r"(?:\+?251[\s\-]?|0)(?:9|7)\d{1}[\s\-]?\d{3}[\s\-]?\d{4}\b")
_ID_RE = re.compile(
    r"\b(?:TIN|National\s+ID|Fayda|Kebele\s+ID|Passport\s+No\.?|Bank\s+Account)\s*[:#\-]?\s*[A-Za-z0-9\-]{4,24}\b",
    re.IGNORECASE,
)

_PARTY_EN_RE = re.compile(
    r"(\b(?:Appellant|Respondent|Plaintiff|Defendant|Accused|Petitioner|Witness|Complainant|Applicant)"
    r"(?:\s+No\.?\s*\d+)?\s*[:\-]\s*)"
    r"((?:[A-Z][a-zA-Z.'\-]+(?:\s+[A-Z][a-zA-Z.'\-]+){1,3}))"
)

_PARTY_AM_RE = re.compile(
    r"((?:ከሳሽ|ተከሳሽ|ይግባኝ\s+ባይ|መልስ\s+ሰጪ|ምስክር|አመልካች|ተጠሪ)\s*[:፡\-]\s*)"
    r"([\u1200-\u137F]{2,}(?:\s+[\u1200-\u137F]{2,}){1,3})"
)

_KEEP_INSTITUTION_KEYWORDS = (
    "federal",
    "prosecutor",
    "ministry",
    "authority",
    "commission",
    "bank",
    "bureau",
    "court",
    "police",
    "corporation",
    "agency",
    "enterprise",
    "ፌዴራል",
    "ዓቃቤ",
    "ሚኒስቴር",
    "ባለሥልጣን",
    "ኮሚሽን",
    "ፍርድ",
    "ፖሊስ",
)


def anonymize_case_text(text: str | None) -> tuple[str | None, int]:
    """Remove unnecessary personal identifiers/names from court case text per Proclamation No. 1321/2024.

    Preserves public institutions, prosecutor/court offices, proclamation references, and statutory holdings.
    Returns `(cleaned_text, redactions_count)`.
    """
    if not text:
        return text, 0

    count = 0

    def _sub_party_en(m: re.Match[str]) -> str:
        nonlocal count
        name = m.group(2)
        if any(k in name.casefold() for k in _KEEP_INSTITUTION_KEYWORDS):
            return m.group(0)
        count += 1
        return f"{m.group(1)}[REDACTED PARTY]"

    def _sub_party_am(m: re.Match[str]) -> str:
        nonlocal count
        name = m.group(2)
        if any(k in name for k in _KEEP_INSTITUTION_KEYWORDS):
            return m.group(0)
        count += 1
        return f"{m.group(1)}[የተሰወረ ስም]"

    cleaned = _PARTY_EN_RE.sub(_sub_party_en, text)
    cleaned = _PARTY_AM_RE.sub(_sub_party_am, cleaned)

    for pattern, token in (
        (_EMAIL_RE, "[REDACTED EMAIL]"),
        (_ETH_PHONE_RE, "[REDACTED PHONE]"),
        (_ID_RE, "[REDACTED ID]"),
    ):
        cleaned, n = pattern.subn(token, cleaned)
        count += n

    return cleaned, count
