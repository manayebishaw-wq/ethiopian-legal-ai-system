"""Shared pytest configuration and PostgreSQL + pgvector fixtures."""

import os
import sys
import uuid
from pathlib import Path

_BACKEND = Path(__file__).resolve().parents[1]
_REPO_ROOT = _BACKEND.parent
for p in (str(_BACKEND), str(_REPO_ROOT)):
    if p not in sys.path:
        sys.path.insert(0, p)

import pytest

try:
    from fastapi.testclient import TestClient
    from sqlalchemy import create_engine, text
    from sqlalchemy.orm import Session, sessionmaker
    _HEAVY_OK = True
except ImportError:
    _HEAVY_OK = False

_TEST_DB = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://legal@localhost:5434/legal_test",
)
os.environ["DATABASE_URL"] = _TEST_DB
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production-123456"
os.environ["ADMIN_EMAIL"] = "admin@test.et"
os.environ["ADMIN_PASSWORD"] = "TestAdmin99!"
os.environ["SEED_DEMO"] = "false"
os.environ["EMBEDDING_BACKEND"] = "local"
os.environ["ASR_BACKEND"] = "none"
os.environ["EMAIL_VERIFICATION_REQUIRED"] = "false"
os.environ["REDIS_URL"] = ""

if _HEAVY_OK:
    from app.api.deps import get_db
    from app.core.database import Base
    from app.core.security import hash_password
    from app.main import create_app
    from app.models.orm import User
    from app.services.seed import ensure_roles_and_categories


def pytest_configure(config):
    config.addinivalue_line("markers", "unit: pure-Python tests, no DB required")
    config.addinivalue_line("markers", "integration: requires PostgreSQL + pgvector")


if _HEAVY_OK:

    def _create_test_engine():
        engine = create_engine(_TEST_DB, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
            conn.commit()
        Base.metadata.drop_all(engine)
        Base.metadata.create_all(engine)
        with engine.connect() as conn:
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_document_embeddings_hnsw "
                    "ON document_embeddings USING hnsw (embedding vector_cosine_ops)"
                )
            )
            conn.commit()
        return engine

    @pytest.fixture(scope="session")
    def engine():
        eng = _create_test_engine()
        yield eng
        Base.metadata.drop_all(eng)
        eng.dispose()

    @pytest.fixture(scope="session")
    def session_factory(engine):
        return sessionmaker(bind=engine, autoflush=False, autocommit=False)

    @pytest.fixture()
    def db(session_factory):
        connection = session_factory.kw["bind"].connect()
        transaction = connection.begin()
        session = Session(bind=connection)
        ensure_roles_and_categories(session)
        yield session
        session.close()
        transaction.rollback()
        connection.close()

    @pytest.fixture()
    def client(db):
        app = create_app()
        app.dependency_overrides[get_db] = lambda: db
        yield TestClient(app)

    @pytest.fixture()
    def admin_user(db):
        user = User(
            email=f"admin_{uuid.uuid4().hex[:8]}@test.et",
            full_name="Test Super Admin",
            hashed_password=hash_password("TestAdmin99!"),
            role="super_admin",
            email_verified=True,
            is_active=True,
        )
        db.add(user)
        db.flush()
        return user

    @pytest.fixture()
    def regular_user(db):
        user = User(
            email=f"user_{uuid.uuid4().hex[:8]}@test.et",
            full_name="Regular User",
            hashed_password=hash_password("UserPass99!"),
            role="user",
            email_verified=True,
            is_active=True,
        )
        db.add(user)
        db.flush()
        return user

    @pytest.fixture()
    def admin_headers(client, admin_user):
        r = client.post(
            "/api/v1/auth/login",
            json={"email": admin_user.email, "password": "TestAdmin99!"},
        )
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['access_token']}"}

    @pytest.fixture()
    def user_headers(client, regular_user):
        r = client.post(
            "/api/v1/auth/login",
            json={"email": regular_user.email, "password": "UserPass99!"},
        )
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['access_token']}"}
