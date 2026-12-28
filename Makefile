# ── Mizan — Ethiopian Legal AI System ────────────────────────────────────────
# Convenience targets for local development and CI.
#
# Usage:
#   make up          Start the full stack (db + redis + backend + web)
#   make down        Stop everything
#   make test        Run backend unit tests (no DB required)
#   make test-int    Run backend integration tests (requires db)
#   make lint        Run Python linter (ruff) + TypeScript type-check
#   make mobile-get  Fetch Flutter dependencies
#   make mobile-run  Run Flutter app on connected device/emulator

.PHONY: up down logs restart test test-int lint \
        mobile-get mobile-run mobile-apk \
        ingest ocr shell-backend shell-db

# ─── Docker Compose ──────────────────────────────────────────────────────────

up:
	docker compose up --build -d
	@echo ""
	@echo "  Web   → http://localhost:3000"
	@echo "  API   → http://localhost:8000/docs"
	@echo "  Admin → http://localhost:3000/admin"

down:
	docker compose down

logs:
	docker compose logs -f

restart:
	docker compose restart backend

# ─── Testing ─────────────────────────────────────────────────────────────────

test:
	cd backend && python -m pytest tests/test_units.py -v

test-int:
	@echo "Make sure 'docker compose up db redis -d' is running first."
	cd backend && python -m pytest tests/test_integration.py -v

test-all:
	@echo "Make sure 'docker compose up db redis -d' is running first."
	cd backend && python -m pytest -v

# ─── Linting / Type-checking ─────────────────────────────────────────────────

lint:
	@echo "── Python (ruff) ──────────────────────────────────────────"
	cd backend && python -m ruff check app tests --fix || true
	@echo "── TypeScript ─────────────────────────────────────────────"
	cd web && npx tsc --noEmit

format:
	cd backend && python -m ruff format app tests || true

# ─── Mobile ──────────────────────────────────────────────────────────────────

mobile-get:
	cd mobile && flutter pub get

mobile-run:
	cd mobile && flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000

mobile-apk:
	cd mobile && flutter build apk --release \
		--dart-define=API_BASE_URL=http://10.0.2.2:8000

mobile-ios:
	cd mobile && flutter run --dart-define=API_BASE_URL=http://localhost:8000

# ─── Scripts ─────────────────────────────────────────────────────────────────

ingest:
	@echo "Usage: make ingest FILE=path/to/doc.pdf"
	python scripts/ingest_docs.py $(FILE)

ocr:
	@echo "Usage: make ocr FILE=path/to/scan.pdf"
	python scripts/ocr_pipeline.py $(FILE)

# ─── Dev shells ──────────────────────────────────────────────────────────────

shell-backend:
	docker compose exec backend bash

shell-db:
	docker compose exec db psql -U legal -d legal
