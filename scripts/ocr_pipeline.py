"""Print per-page text extracted from a PDF or image.

Usage (from the repository root):
    python scripts/ocr_pipeline.py path/to/scan.pdf
    python scripts/ocr_pipeline.py path/to/scan.pdf --out pages.json
"""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.services.ocr import extract_pages


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract Amharic and English text from a legal scan.")
    parser.add_argument("path", type=Path)
    parser.add_argument("--out", type=Path, default=None, help="Write JSON to this file. Default: print it.")
    args = parser.parse_args()
    pages, notice = extract_pages(args.path)
    payload = {
        "notice": notice,
        "pages": [{"page_number": page.page_number, "text": page.text} for page in pages],
    }
    rendered = json.dumps(payload, ensure_ascii=False, indent=2)
    if args.out:
        args.out.write_text(rendered, encoding="utf-8")
    else:
        print(rendered)


if __name__ == "__main__":
    main()
