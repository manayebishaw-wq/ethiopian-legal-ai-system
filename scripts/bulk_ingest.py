#!/usr/bin/env python3
"""
Bulk-ingest a folder of legal PDFs/images/text files into the vector database.

Usage (from repository root):
    # Ingest every PDF in a directory
    python scripts/bulk_ingest.py data/

    # Ingest with explicit metadata for all files
    python scripts/bulk_ingest.py data/ --institution "Federal Negarit Gazeta" --document-type proclamation

    # Dry-run — show what would be ingested without touching the DB
    python scripts/bulk_ingest.py data/ --dry-run

    # Ingest only files matching a pattern, skip already-indexed (default)
    python scripts/bulk_ingest.py data/ --pattern "*.pdf" --workers 4

    # Force re-ingest even if content hash already exists
    python scripts/bulk_ingest.py data/ --force

Environment:
    DATABASE_URL   PostgreSQL connection string (falls back to .env or default)
    UPLOAD_DIR     Where files are stored after ingestion
"""

import argparse
import logging
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

# Load .env if present
_env_file = ROOT / ".env"
if _env_file.exists():
    for line in _env_file.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, _, val = line.partition("=")
            os.environ.setdefault(key.strip(), val.strip())

from app.core.database import SessionLocal, init_db
from app.services.ingestion import ingest_path

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-7s  %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("bulk_ingest")

SUPPORTED = {".pdf", ".txt", ".md", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".webp"}


def collect_files(root: Path, pattern: str) -> list[Path]:
    """Return all matching files under root, sorted."""
    files = sorted(root.rglob(pattern) if "**" in pattern or "*" in pattern else [root / pattern])
    if not files:
        # Try as a plain glob from root
        files = sorted(root.rglob("*"))
    return [f for f in files if f.is_file() and f.suffix.lower() in SUPPORTED]


def _ingest_one(
    path: Path,
    overrides: dict,
    force: bool,
    dry_run: bool,
) -> tuple[str, str, str]:
    """Ingest a single file. Returns (status, path_str, title_or_error)."""
    if dry_run:
        return ("dry-run", str(path), path.name)
    try:
        with SessionLocal() as db:
            doc = ingest_path(
                db,
                path,
                created_by=None,
                overrides={k: v for k, v in overrides.items() if v is not None},
                force=force,
            )
        return (doc.status, str(path), doc.title)
    except Exception as exc:
        return ("error", str(path), str(exc))


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Bulk-ingest a folder of legal documents into the Mizan vector index.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument("directory", type=Path, help="Directory containing documents to ingest")
    parser.add_argument("--pattern", default="*", help="Glob pattern within directory (default: *)")
    parser.add_argument("--workers", type=int, default=2, help="Parallel ingest workers (default: 2)")
    parser.add_argument("--force", action="store_true", help="Re-ingest even if content hash exists")
    parser.add_argument("--dry-run", action="store_true", help="Show files without ingesting")

    # Metadata overrides applied to ALL files (useful for a consistent batch)
    meta = parser.add_argument_group("metadata overrides (applied to every file in the batch)")
    meta.add_argument("--institution", help="Override institution for all files")
    meta.add_argument("--document-type", help="Override document_type for all files")
    meta.add_argument("--language", choices=["en", "am", "mul"], help="Override language for all files")
    meta.add_argument("--year", type=int, help="Override year for all files")

    args = parser.parse_args()

    if not args.directory.is_dir():
        sys.exit(f"Error: '{args.directory}' is not a directory.")

    files = collect_files(args.directory, args.pattern)
    if not files:
        sys.exit(f"No supported files found under '{args.directory}' matching '{args.pattern}'.")

    logger.info("Found %d files to process", len(files))
    if args.dry_run:
        logger.info("[DRY-RUN] No database writes will be performed.")
        for f in files:
            logger.info("  would ingest: %s", f)
        return

    init_db()

    overrides = {
        "institution": args.institution,
        "document_type": args.document_type,
        "language": args.language,
        "year": args.year,
    }

    counters = {"ready": 0, "error": 0, "skipped": 0}
    start = time.perf_counter()

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {
            pool.submit(_ingest_one, f, overrides, args.force, args.dry_run): f
            for f in files
        }
        for i, future in enumerate(as_completed(futures), 1):
            status, path_str, detail = future.result()
            short = Path(path_str).name
            if status == "ready":
                counters["ready"] += 1
                logger.info("[%d/%d] ✓  %s  →  %s", i, len(files), short, detail)
            elif status == "error":
                counters["error"] += 1
                logger.error("[%d/%d] ✗  %s  →  %s", i, len(files), short, detail)
            else:
                # status is 'processing' means already-indexed / duplicate
                counters["skipped"] += 1
                logger.info("[%d/%d] ↷  %s  (already indexed)", i, len(files), short)

    elapsed = time.perf_counter() - start
    logger.info(
        "Done in %.1fs  —  %d indexed  |  %d skipped  |  %d errors",
        elapsed,
        counters["ready"],
        counters["skipped"],
        counters["error"],
    )
    if counters["error"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
