"""Test fixtures for backend tests."""

import uuid as _uuid
from typing import Generator, Optional

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from tests.db_helpers import PG_TEST_DATABASE_URL

# SQLite in-memory engine — creates a fresh DB per test function
TEST_DATABASE_URL = "sqlite:///:memory:"


def unique_email(base: str = "test") -> str:
    """Generate a unique email to avoid UNIQUE constraint failures between tests."""
    return f"{base}-{_uuid.uuid4().hex[:8]}@test.com"


# -- per-test SQLite session (for simple CRUD unit tests without UUID FK issues) --


@pytest.fixture()
def sqlite_session() -> Generator[Session, None, None]:
    """Provide a fresh SQLite engine + session per test (no data leakage)."""
    engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})

    # Import models and create tables
    from app.models import Base
    Base.metadata.create_all(engine)

    SessionLocal = sessionmaker(bind=engine, class_=Session)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


# -- Auth helper fixture --


@pytest.fixture()
def test_user_id():
    """Return a fixed test user UUID (shared across auth and model fixtures)."""
    return _uuid.uuid4()


@pytest.fixture()
def test_user_auth(test_user_id):
    """Return auth headers for the test user."""
    from app.security import create_access_token

    token = create_access_token(subject=str(test_user_id))
    return {'Authorization': f'Bearer {token}'}


# -- Exercise factory fixture (uses the same user, writes to sqlite_session) --


@pytest.fixture()
def create_exercise(sqlite_session, test_user_id):
    """Helper to create Exercise rows directly in the test DB."""
    from app.models.exercise import Exercise

    def _factory(name: str, tags: list[str] | None = None) -> Exercise:
        exercise = Exercise(user_id=test_user_id, name=name, tags=tags or [])
        sqlite_session.add(exercise)
        sqlite_session.commit()
        sqlite_session.refresh(exercise)
        return exercise

    return _factory


# -- PostgreSQL test DB helpers for API endpoint tests (UUID FK support) --


@pytest.fixture(scope="session")
def pg_engine():
    """Shared engine for the test PostgreSQL database (session-scoped for speed)."""
    eng = create_engine(PG_TEST_DATABASE_URL, pool_pre_ping=True)
    try:
        yield eng
    finally:
        eng.dispose()


# -- SQLite client fixture (for simple CRUD unit tests) --


@pytest.fixture()
def sqlite_client(sqlite_session):
    """FastAPI TestClient wired to the in-memory SQLite session for simple tests."""
    from app.deps import get_db
    from app.main import create_app

    app = create_app()

    async def _override_get_db():
        yield sqlite_session

    app.dependency_overrides[get_db] = _override_get_db

    with TestClient(app) as test_client:
        yield test_client


# -- PG client fixture (for API endpoint tests that need UUID FK support) --


@pytest.fixture()
def pg_client():
    """FastAPI TestClient wired to the PostgreSQL test database for API endpoint tests."""
    from app import config
    from app.deps import get_db
    from app.main import create_app

    old_url = config.settings.DATABASE_URL
    config.settings.DATABASE_URL = PG_TEST_DATABASE_URL

    eng = create_engine(PG_TEST_DATABASE_URL, pool_pre_ping=True)
    # Provision the schema (idempotent) so both local runs and
    # docker-compose.test.yml work without a separate setup step.
    from app.models import Base

    Base.metadata.create_all(eng)
    SessionLocal = sessionmaker(bind=eng, class_=Session)

    app = create_app()

    async def _override_get_db():
        yield SessionLocal()

    app.dependency_overrides[get_db] = _override_get_db

    with TestClient(app) as test_client:
        yield test_client

    eng.dispose()
    config.settings.DATABASE_URL = old_url
