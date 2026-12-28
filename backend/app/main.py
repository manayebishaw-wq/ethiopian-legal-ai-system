"""FastAPI application factory with security headers, rate limiting, CORS, and all v1 routers."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address

from app.api.routes import (
    admin,
    assistant,
    auth,
    billing,
    bookmarks,
    cases,
    contact,
    documents,
    history,
    meta,
    organizations,
    search,
    users,
)
from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.services.index_meta import EmbeddingMismatch
from app.services.seed import ensure_admin, ensure_default_plans, ensure_roles_and_categories, sync_demo_documents
from app.services.subscriptions import PlanUpgradeRequiredError

logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    settings = get_settings()
    settings.original_docs_dir.mkdir(parents=True, exist_ok=True)
    settings.processed_docs_dir.mkdir(parents=True, exist_ok=True)
    settings.temp_dir.mkdir(parents=True, exist_ok=True)

    init_db()
    with SessionLocal() as db:
        ensure_roles_and_categories(db)
        ensure_default_plans(db)
        admin_user = ensure_admin(db)
        if settings.seed_demo:
            try:
                sync_demo_documents(db, admin_user.id)
            except EmbeddingMismatch:
                logger.error(
                    "Demonstration documents were not refreshed because the embedding model changed. "
                    "Sign in as an administrator and run Re-embed all documents."
                )
            except Exception:
                logger.exception("Demonstration documents could not be indexed")
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        summary="AI-powered hybrid legal document search, RAG assistant, voice search, and court case retrieval for Ethiopia.",
        version="2.0.0",
        lifespan=lifespan,
    )
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.add_middleware(SlowAPIMiddleware)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list or ["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @app.exception_handler(PlanUpgradeRequiredError)
    async def plan_upgrade_exception_handler(request: Request, exc: PlanUpgradeRequiredError):
        return JSONResponse(
            status_code=402,
            content={
                "detail": exc.detail,
                "code": "QUOTA_EXCEEDED" if exc.quota_exceeded else "PLAN_UPGRADE_REQUIRED",
                "feature": exc.feature,
                "required_plan": exc.required_plan,
                "current_plan": exc.current_plan,
                "quota_exceeded": exc.quota_exceeded,
                "limit": exc.limit,
                "used": exc.used,
                "upgrade_url": "/pricing",
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content={"detail": "An internal server error occurred. Please try again later."},
        )

    app.include_router(meta.router, prefix="/api/v1", tags=["meta"])
    app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
    app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
    app.include_router(documents.router, prefix="/api/v1/documents", tags=["documents"])
    app.include_router(search.router, prefix="/api/v1/search", tags=["search"])
    app.include_router(assistant.router, prefix="/api/v1/assistant", tags=["assistant"])
    app.include_router(cases.router, prefix="/api/v1/cases", tags=["cases"])
    app.include_router(bookmarks.router, prefix="/api/v1/bookmarks", tags=["bookmarks"])
    app.include_router(history.router, prefix="/api/v1/history", tags=["history"])
    app.include_router(admin.router, prefix="/api/v1/admin", tags=["admin"])
    app.include_router(billing.router, prefix="/api/v1/billing", tags=["billing"])
    app.include_router(organizations.router, prefix="/api/v1/organizations", tags=["organizations"])
    app.include_router(contact.router, prefix="/api/v1/contact", tags=["contact"])

    @app.get("/health")
    def root_health() -> dict:
        return {"status": "ok"}

    @app.get("/")
    def root() -> dict:
        return {
            "name": settings.app_name,
            "version": "2.0.0",
            "docs": "/docs",
            "health": "/health",
            "api_v1": "/api/v1",
        }

    return app


app = create_app()
