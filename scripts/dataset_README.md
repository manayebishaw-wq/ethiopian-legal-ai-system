# Dataset Upload Guide

This guide explains how to ingest your Ethiopian legal document dataset into Mizan.

---

## Supported File Formats

| Format | Notes |
|---|---|
| `.pdf` | Native text extraction + OCR fallback for scanned pages |
| `.txt` / `.md` | Direct text ingestion, fastest |
| `.png` / `.jpg` / `.jpeg` | Full OCR via Tesseract (`amh+eng`) |
| `.tif` / `.tiff` / `.webp` | Same as above |

Maximum file size: **15 MB** per file (configurable via `MAX_UPLOAD_BYTES`).

---

## Step 1 — Start the system

```bash
docker compose up --build -d
# Wait for healthy status
docker compose ps
```

---

## Step 2 — Inspect your dataset (optional but recommended)

```bash
python scripts/prepare_dataset.py /path/to/your/dataset/

# Example output:
# Found 142 files
# By extension:   .pdf: 118   .txt: 24
# By language:    en: 97   am: 41   mul: 4
# By type:        proclamation: 89   regulation: 31   ...
# Manifest written to: /path/to/your/dataset/manifest.csv
```

Review `manifest.csv` in a spreadsheet to see what was auto-detected and correct any misclassifications.

---

## Step 3 — Bulk ingest your dataset

### Option A — Docker exec (recommended, runs OCR inside the container)

```bash
# Copy dataset into the container
docker compose cp /path/to/your/dataset/ backend:/tmp/dataset/

# Run bulk ingest inside the container
docker compose exec backend python /app/../scripts/bulk_ingest.py /tmp/dataset/ --workers 2

# With metadata override for a consistent batch
docker compose exec backend python /app/../scripts/bulk_ingest.py /tmp/dataset/ \
  --institution "Federal Negarit Gazeta" \
  --document-type proclamation \
  --workers 2
```

### Option B — Run locally (requires DATABASE_URL set)

```bash
# Set the database URL
export DATABASE_URL=postgresql+psycopg://legal:legal@localhost:5432/legal

python scripts/bulk_ingest.py /path/to/your/dataset/ --workers 4
```

### Option C — Upload via web admin panel

1. Go to http://localhost:3000/admin
2. Sign in as `admin@legal.et` / `ChangeMe123!`
3. Use the upload form for individual files
4. Each file is OCR'd and embedded automatically

### Option D — Upload via mobile admin tab

1. Open the Mizan app
2. Sign in as admin
3. Tap the **Upload** tab (bottom nav, admin only)
4. Select a PDF/image from your device

---

## Step 4 — Verify ingestion

```bash
# Check document count
curl http://localhost:8000/api/v1/documents | python -m json.tool | grep '"total"'

# Check a specific search works
curl -X POST http://localhost:8000/api/v1/search \
  -H "Content-Type: application/json" \
  -d '{"query": "proclamation"}'
```

Or open http://localhost:3000 and search.

---

## Embedding backends

By default the system uses a **local hash-based embedder** (no downloads, works offline).
For better semantic search quality over Ethiopian legal text:

### Option 1 — Multilingual sentence-transformers (free, ~500 MB download)

```bash
# In .env or docker-compose.yml
EMBEDDING_BACKEND=sentence_transformers
ST_MODEL=intfloat/multilingual-e5-small

# After changing, re-embed:
curl -X POST http://localhost:8000/api/v1/documents/reindex \
  -H "Authorization: Bearer <admin_token>"
```

### Option 2 — OpenAI text-embedding-3-small (best quality)

```bash
EMBEDDING_BACKEND=openai
OPENAI_API_KEY=sk-...
```

---

## Amharic OCR tips

- Tesseract with `amh+eng` language data is pre-installed in the Docker image
- For better results on hand-written or low-quality scans, set `OCR_ENGINE=easyocr` and add `easyocr` to `requirements-ai.txt`
- Run `python scripts/ocr_pipeline.py yourfile.pdf` to preview extracted text before ingesting

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `EmbeddingMismatch` error | The embedding model changed. Run Re-embed All in admin panel |
| File fails with `No text could be extracted` | The scan quality is too low for OCR. Try `OCR_ENGINE=easyocr` |
| Amharic text garbled | Confirm Tesseract `amh` language pack is installed: `tesseract --list-langs` |
| Upload times out | Increase `MAX_UPLOAD_BYTES` or split large PDFs first |
| Search returns poor results | Switch to `sentence_transformers` or `openai` embedding backend |
