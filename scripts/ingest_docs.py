"""Chunk a file and store it in PostgreSQL.

Usage (from the repository root, with DATABASE_URL set):
    python scripts/ingest_docs.py samples/proclamation.pdf --title "Income Tax Proclamation"
"""

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.database import SessionLocal, init_db
from app.services.ingestion import ingest_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest legal PDFs, scans, or text files into the vector index.")
    parser.add_argument("paths", nargs="+", type=Path)
    parser.add_argument("--title")
    parser.add_argument("--proclamation-number")
    parser.add_argument("--year", type=int)
    parser.add_argument("--institution")
    parser.add_argument("--document-type")
    parser.add_argument("--language")
    args = parser.parse_args()
    overrides = {
        "title": args.title,
        "proclamation_number": args.proclamation_number,
        "year": args.year,
        "institution": args.institution,
        "document_type": args.document_type,
        "language": args.language,
    }
    init_db()
    with SessionLocal() as db:
        for path in args.paths:
            document = ingest_path(db, path, overrides=overrides)
            print(f"{document.status}\t{document.id}\t{document.title}")


if __name__ == "__main__":
    main()
