FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
        tesseract-ocr \
        tesseract-ocr-eng \
        tesseract-ocr-amh \
        poppler-utils \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

COPY backend/requirements.txt /workspace/backend/requirements.txt
RUN pip install --no-cache-dir -r /workspace/backend/requirements.txt

COPY ai-engine /workspace/ai-engine
COPY backend /workspace/backend
COPY database /workspace/database

RUN mkdir -p /workspace/storage/original_documents \
             /workspace/storage/processed_documents \
             /workspace/storage/temporary \
             /workspace/database/backups

WORKDIR /workspace/backend
EXPOSE 8000

CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
