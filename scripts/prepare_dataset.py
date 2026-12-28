#!/usr/bin/env python3
"""
Inspect and validate a dataset folder before ingestion.

Usage:
    python scripts/prepare_dataset.py data/

Outputs a summary table and writes a manifest CSV for review:
    data/manifest.csv

The manifest has columns:
    file, size_kb, extension, language_guess, type_guess, year_guess,
    proclamation_number_guess, recommended_action
"""

import argparse
import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

SUPPORTED = {".pdf", ".txt", ".md", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".webp"}

_NUMBER = re.compile(
    r"(?:Proclamation|Regulation|Directive)\s+No\.?\s*([A-Za-z0-9]+/[A-Za-z0-9]+)",
    re.IGNORECASE,
)
_AMHARIC_NUMBER = re.compile(r"(?:አዋጅ|ደንብ)\s+ቁጥር\s*([A-Za-z0-9]+/[A-Za-z0-9]+)")
_YEAR = re.compile(r"\b(19[4-9]\d|20\d{2})\b")

_TYPE_PATTERNS = (
    ("constitution", ("constitution", "ሕገ")),
    ("judgment", ("judgment", "judgement", "ፍርድ")),
    ("directive", ("directive", "መመሪያ")),
    ("regulation", ("regulation", "ደንብ")),
    ("proclamation", ("proclamation", "አዋጅ")),
)


def _sniff_text(path: Path, max_bytes: int = 8192) -> str:
    """Read the first max_bytes of a text/PDF file for analysis."""
    try:
        if path.suffix.lower() in (".txt", ".md"):
            return path.read_text(encoding="utf-8", errors="replace")[:max_bytes]
        if path.suffix.lower() == ".pdf":
            # Try pypdf without full app import
            try:
                from pypdf import PdfReader
                reader = PdfReader(str(path))
                text = ""
                for page in reader.pages[:5]:
                    text += (page.extract_text() or "") + "\n"
                    if len(text) >= max_bytes:
                        break
                return text[:max_bytes]
            except Exception:
                return ""
        return ""
    except Exception:
        return ""


def _guess_language(text: str) -> str:
    ethiopic = len(re.findall(r"[\u1200-\u137F]", text))
    latin = len(re.findall(r"[A-Za-z]", text))
    if ethiopic > 20 and ethiopic >= latin:
        return "am"
    if latin > 20 and latin > ethiopic:
        return "en"
    if ethiopic and latin:
        return "mul"
    return "unknown"


def _guess_type(text: str, name: str) -> str:
    combined = (name + " " + text[:2000]).casefold()
    for t_name, needles in _TYPE_PATTERNS:
        if any(n.casefold() in combined for n in needles):
            return t_name
    return "other"


def _guess_number(text: str) -> str:
    for pat in (_NUMBER, _AMHARIC_NUMBER):
        m = pat.search(text[:4000])
        if m:
            return re.sub(r"\s+", "", m.group(1))
    return ""


def _guess_year(number: str, text: str) -> str:
    if number and "/" in number:
        tail = number.rsplit("/", 1)[-1]
        if tail.isdigit() and 1940 <= int(tail) <= 2100:
            return tail
    m = _YEAR.search(text[:4000])
    return m.group(1) if m else ""


def analyse_directory(directory: Path) -> list[dict]:
    rows = []
    files = sorted(
        [f for f in directory.rglob("*") if f.is_file() and f.suffix.lower() in SUPPORTED]
    )
    total = len(files)
    for i, path in enumerate(files, 1):
        print(f"\r  Analysing {i}/{total} …", end="", flush=True)
        size_kb = round(path.stat().st_size / 1024, 1)
        text = _sniff_text(path)
        lang = _guess_language(text)
        doc_type = _guess_type(text, path.name)
        number = _guess_number(text)
        year = _guess_year(number, text)
        # Recommend skip for tiny files
        action = "ingest"
        if size_kb < 1 and not text.strip():
            action = "skip (empty)"
        elif size_kb > 50_000:
            action = "warn (very large)"
        rows.append(
            {
                "file": str(path.relative_to(directory)),
                "size_kb": size_kb,
                "extension": path.suffix.lower(),
                "language_guess": lang,
                "type_guess": doc_type,
                "year_guess": year,
                "proclamation_number_guess": number,
                "recommended_action": action,
            }
        )
    print()
    return rows


def print_summary(rows: list[dict]) -> None:
    from collections import Counter
    total = len(rows)
    ext_count = Counter(r["extension"] for r in rows)
    lang_count = Counter(r["language_guess"] for r in rows)
    type_count = Counter(r["type_guess"] for r in rows)
    skip_count = sum(1 for r in rows if r["recommended_action"] != "ingest")
    total_mb = sum(r["size_kb"] for r in rows) / 1024

    print("\n" + "=" * 60)
    print(f"  Dataset summary  ({total} files, {total_mb:.1f} MB)")
    print("=" * 60)
    print("\nBy extension:")
    for ext, n in ext_count.most_common():
        print(f"  {ext:10s}  {n:4d}")
    print("\nBy detected language:")
    for lang, n in lang_count.most_common():
        print(f"  {lang:10s}  {n:4d}")
    print("\nBy detected document type:")
    for t, n in type_count.most_common():
        print(f"  {t:15s}  {n:4d}")
    print(f"\nFiles to skip: {skip_count}")
    print("=" * 60)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Inspect a dataset folder and produce an ingest manifest."
    )
    parser.add_argument("directory", type=Path, help="Dataset root directory")
    parser.add_argument(
        "--csv",
        type=Path,
        default=None,
        help="Write manifest CSV to this path (default: <directory>/manifest.csv)",
    )
    args = parser.parse_args()

    if not args.directory.is_dir():
        sys.exit(f"'{args.directory}' is not a directory.")

    print(f"Scanning {args.directory} …")
    rows = analyse_directory(args.directory)

    if not rows:
        sys.exit("No supported files found.")

    print_summary(rows)

    csv_path = args.csv or (args.directory / "manifest.csv")
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nManifest written to: {csv_path}")
    print("\nNext step — ingest the dataset:")
    print(f"  python scripts/bulk_ingest.py {args.directory}")


if __name__ == "__main__":
    main()
