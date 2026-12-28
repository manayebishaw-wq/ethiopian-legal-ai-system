"""PDF validation, PyMuPDF page text extraction, and Amharic/English OCR with confidence scoring."""

from __future__ import annotations

import io
import logging
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

logger = logging.getLogger(__name__)

MAX_TEXT_PAGES = 300
MAX_OCR_PAGES = 60
_easyocr_reader = None


class DocumentValidationError(ValueError):
    """Raised when an uploaded file fails format, encryption, or integrity checks."""


@dataclass
class ExtractedPage:
    page_number: int
    text: str
    language: str
    ocr_confidence: float | None
    extraction_method: str
    used_ocr: bool = False


def clean_legal_text(text: str) -> str:
    """Clean extraction/OCR whitespace noise while preserving Ethiopic script and legal headings."""
    text = text.replace("\x00", "")
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # Fix soft-hyphen line breaks in English words
    text = re.sub(r"([A-Za-z])-\n([A-Za-z])", r"\1\2", text)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def detect_script_language(text: str) -> str:
    """Detect whether text is primarily Amharic (Ethiopic), English (Latin), or bilingual (mul)."""
    ethiopic = len(re.findall(r"[\u1200-\u137F]", text or ""))
    latin = len(re.findall(r"[A-Za-z]", text or ""))
    if ethiopic > 20 and latin > 20 and min(ethiopic, latin) / max(ethiopic, latin) > 0.25:
        return "mul"
    if ethiopic >= 12 and ethiopic >= latin:
        return "am"
    if latin >= 12:
        return "en"
    if ethiopic > 0 and latin > 0:
        return "mul"
    if ethiopic > 0:
        return "am"
    return "en"


def validate_file_payload(path: Path, data: bytes | None = None) -> None:
    """Validate file existence, non-empty payload, and real PDF magic header/structure."""
    suffix = path.suffix.lower()
    if data is None:
        if not path.exists():
            raise DocumentValidationError("The file does not exist on disk.")
        data = path.read_bytes()
    if not data:
        raise DocumentValidationError("The uploaded file is empty (0 bytes).")

    if suffix == ".pdf":
        if not data.lstrip()[:16].startswith(b"%PDF-"):
            raise DocumentValidationError("Invalid PDF file: missing %PDF signature.")
        try:
            import pymupdf
        except ImportError:
            import fitz as pymupdf  # type: ignore

        try:
            doc = pymupdf.open(stream=data, filetype="pdf")
        except Exception as exc:
            raise DocumentValidationError(f"Corrupt or unreadable PDF file: {exc}") from exc

        try:
            if doc.needs_pass:
                raise DocumentValidationError(
                    "This PDF is password-protected/encrypted. Upload an unencrypted copy."
                )
            if doc.page_count == 0:
                raise DocumentValidationError("The PDF contains zero pages.")
        finally:
            doc.close()


def extract_document_pages(
    path: Path,
    *,
    ocr_engine: str = "tesseract",
    ocr_languages: str = "amh+eng",
    progress_cb=None,
) -> tuple[list[ExtractedPage], str | None]:
    """Extract text page by page from PDF, TXT/MD, or scanned image."""
    path = Path(path)
    data = path.read_bytes()
    validate_file_payload(path, data)

    suffix = path.suffix.lower()
    if suffix in {".txt", ".md"}:
        raw = clean_legal_text(data.decode("utf-8", errors="replace"))
        if not raw:
            raise DocumentValidationError("The text file contains no readable characters.")
        return [
            ExtractedPage(
                page_number=1,
                text=raw,
                language=detect_script_language(raw),
                ocr_confidence=1.0,
                extraction_method="plain_text",
                used_ocr=False,
            )
        ], None

    if suffix in {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".webp", ".bmp"}:
        from PIL import Image

        with Image.open(io.BytesIO(data)) as img:
            text, conf, method = _ocr_image(img, ocr_engine=ocr_engine, ocr_languages=ocr_languages)
        cleaned = clean_legal_text(text)
        if not cleaned:
            raise DocumentValidationError("OCR did not find readable text in this image scan.")
        return [
            ExtractedPage(
                page_number=1,
                text=cleaned,
                language=detect_script_language(cleaned),
                ocr_confidence=conf,
                extraction_method=method,
                used_ocr=True,
            )
        ], None

    if suffix == ".pdf":
        return _extract_pdf_pages(
            path,
            data,
            ocr_engine=ocr_engine,
            ocr_languages=ocr_languages,
            progress_cb=progress_cb,
        )

    raise DocumentValidationError("Unsupported format. Upload a PDF, TXT/MD, or scan image (PNG, JPG, TIFF, WEBP).")


def _extract_pdf_pages(
    path: Path,
    data: bytes,
    *,
    ocr_engine: str,
    ocr_languages: str,
    progress_cb=None,
) -> tuple[list[ExtractedPage], str | None]:
    try:
        import pymupdf
    except ImportError:
        import fitz as pymupdf  # type: ignore

    from PIL import Image

    doc = pymupdf.open(stream=data, filetype="pdf")
    notices: list[str] = []
    total_pages = doc.page_count
    process_pages = min(total_pages, MAX_TEXT_PAGES)
    if total_pages > MAX_TEXT_PAGES:
        notices.append(f"Only the first {MAX_TEXT_PAGES} of {total_pages} pages were indexed.")

    extracted: list[ExtractedPage] = []
    ocr_count = 0
    ocr_errors: list[str] = []

    try:
        for idx in range(process_pages):
            page_num = idx + 1
            page = doc[idx]
            native_text = clean_legal_text(page.get_text("text") or "")

            if _looks_readable(native_text):
                extracted.append(
                    ExtractedPage(
                        page_number=page_num,
                        text=native_text,
                        language=detect_script_language(native_text),
                        ocr_confidence=None,
                        extraction_method="pymupdf",
                        used_ocr=False,
                    )
                )
            elif ocr_count < MAX_OCR_PAGES:
                ocr_count += 1
                try:
                    pix = page.get_pixmap(dpi=220, alpha=False)
                    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                    ocr_text, conf, method = _ocr_image(
                        img,
                        ocr_engine=ocr_engine,
                        ocr_languages=ocr_languages,
                    )
                    cleaned_ocr = clean_legal_text(ocr_text)
                    if len(cleaned_ocr) >= len(native_text):
                        extracted.append(
                            ExtractedPage(
                                page_number=page_num,
                                text=cleaned_ocr,
                                language=detect_script_language(cleaned_ocr),
                                ocr_confidence=conf,
                                extraction_method=method,
                                used_ocr=True,
                            )
                        )
                    else:
                        extracted.append(
                            ExtractedPage(
                                page_number=page_num,
                                text=native_text,
                                language=detect_script_language(native_text),
                                ocr_confidence=conf,
                                extraction_method="pymupdf",
                                used_ocr=False,
                            )
                        )
                except Exception as exc:
                    ocr_errors.append(f"p.{page_num}: {exc}")
                    extracted.append(
                        ExtractedPage(
                            page_number=page_num,
                            text=native_text,
                            language=detect_script_language(native_text),
                            ocr_confidence=0.0 if not native_text else None,
                            extraction_method="pymupdf",
                            used_ocr=False,
                        )
                    )
            else:
                extracted.append(
                    ExtractedPage(
                        page_number=page_num,
                        text=native_text,
                        language=detect_script_language(native_text),
                        ocr_confidence=None,
                        extraction_method="pymupdf",
                        used_ocr=False,
                    )
                )

            if progress_cb:
                progress_cb(page_num, process_pages, ocr_count)
    finally:
        doc.close()

    if ocr_count >= MAX_OCR_PAGES and total_pages > MAX_OCR_PAGES:
        notices.append(f"OCR was capped at {MAX_OCR_PAGES} scanned pages.")

    non_empty = sum(len(p.text.strip()) for p in extracted)
    if non_empty < 20:
        detail = "; ".join(ocr_errors[:3]) if ocr_errors else "No selectable text or recognizable OCR text found."
        raise DocumentValidationError(
            f"Could not extract usable text from '{path.name}'. {detail}"
        )

    if ocr_errors:
        notices.append(f"Some scanned pages failed OCR ({len(ocr_errors)} page(s)).")

    return extracted, " ".join(notices) if notices else None


def _looks_readable(text: str) -> bool:
    stripped = text.strip()
    if len(stripped) < 30:
        return False
    letters = len(re.findall(r"[A-Za-z\u1200-\u137F0-9]", stripped))
    return letters >= 15


def _ocr_image(image, *, ocr_engine: str, ocr_languages: str) -> tuple[str, float, str]:
    engine = (ocr_engine or "tesseract").strip().lower()
    if engine == "easyocr":
        return _easyocr_text(image)
    return _tesseract_text(image, ocr_languages=ocr_languages)


def _tesseract_text(image, *, ocr_languages: str) -> tuple[str, float, str]:
    import pytesseract

    _configure_tesseract_cmd(pytesseract)
    langs_to_try = [ocr_languages] if ocr_languages else ["amh+eng"]
    if "eng" not in langs_to_try:
        langs_to_try.append("eng")

    last_exc: Exception | None = None
    for idx, lang_spec in enumerate(langs_to_try):
        try:
            data = pytesseract.image_to_data(
                image,
                lang=lang_spec,
                output_type=pytesseract.Output.DICT,
            )
            words: list[str] = []
            confs: list[float] = []
            prev_line = None
            for word, conf_raw, block_num, par_num, line_num in zip(
                data.get("text", []),
                data.get("conf", []),
                data.get("block_num", []),
                data.get("par_num", []),
                data.get("line_num", []),
            ):
                token = str(word or "").strip()
                line_key = (block_num, par_num, line_num)
                if prev_line is not None and line_key != prev_line and words:
                    words.append("\n")
                prev_line = line_key
                if token:
                    words.append(token)
                try:
                    conf_val = float(conf_raw)
                    if conf_val >= 0:
                        confs.append(conf_val / 100.0)
                except (TypeError, ValueError):
                    pass

            text = " ".join(words).replace(" \n ", "\n").strip()
            if not text:
                text = (pytesseract.image_to_string(image, lang=lang_spec) or "").strip()
            avg_conf = round(sum(confs) / len(confs), 3) if confs else (0.7 if text else 0.0)
            method = f"tesseract_{lang_spec.replace('+', '_')}" if idx == 0 else "tesseract_eng_fallback"
            return text, avg_conf, method
        except Exception as exc:
            last_exc = exc
            logger.warning("Tesseract OCR with lang=%s failed: %s", lang_spec, exc)

    raise DocumentValidationError(
        "Tesseract OCR failed. Ensure Tesseract binary and language packs (amh, eng) are installed."
    ) from last_exc


def _configure_tesseract_cmd(pytesseract_mod) -> None:
    win_default = Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe")
    if win_default.exists():
        pytesseract_mod.pytesseract.tesseract_cmd = str(win_default)


def _easyocr_text(image) -> tuple[str, float, str]:
    global _easyocr_reader
    import easyocr
    import numpy as np

    if _easyocr_reader is None:
        _easyocr_reader = easyocr.Reader(["am", "en"], gpu=False)
    results = _easyocr_reader.readtext(np.array(image), detail=1)
    lines: list[str] = []
    confs: list[float] = []
    for item in results:
        if len(item) >= 3:
            lines.append(str(item[1]))
            confs.append(float(item[2]))
    avg_conf = round(sum(confs) / len(confs), 3) if confs else 0.0
    return "\n".join(lines), avg_conf, "easyocr"


def render_pdf_page_png(path: Path, page_number: int, dpi: int = 150) -> bytes:
    """Render a single PDF page to PNG bytes for the document reader."""
    try:
        import pymupdf
    except ImportError:
        import fitz as pymupdf  # type: ignore

    doc = pymupdf.open(str(path))
    try:
        if page_number < 1 or page_number > doc.page_count:
            raise ValueError(f"Page {page_number} out of range (1..{doc.page_count}).")
        pix = doc[page_number - 1].get_pixmap(dpi=dpi, alpha=False)
        return pix.tobytes("png")
    finally:
        doc.close()


def aggregate_ocr_confidence(pages: Iterable[ExtractedPage]) -> tuple[float | None, str]:
    """Compute average OCR confidence across OCR'd pages and summarize extraction method."""
    page_list = list(pages)
    ocr_confs = [p.ocr_confidence for p in page_list if p.used_ocr and p.ocr_confidence is not None]
    methods = {p.extraction_method for p in page_list}
    if len(methods) == 1:
        method_summary = next(iter(methods))
    elif any("tesseract" in m or "easyocr" in m for m in methods):
        method_summary = "hybrid_ocr"
    else:
        method_summary = "pymupdf"

    if ocr_confs:
        return round(sum(ocr_confs) / len(ocr_confs), 3), method_summary
    if all(p.extraction_method == "plain_text" for p in page_list):
        return 1.0, "plain_text"
    return None, method_summary
