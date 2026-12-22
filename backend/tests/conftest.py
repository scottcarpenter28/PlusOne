"""Test fixtures: database, httpx client, and auth helpers.

Requires a running PostgreSQL instance for TEST_DATABASE_URL (default points
at the Docker Compose postgres service).  Set it explicitly if needed:

    export TEST_DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/fitness_tracker_test
"""

import os
import uuid as _uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv(
    'TEST_DATABASE_URL',
    'postgresql+psycopg2://postgres:postgres@localhost:5432/fitness_tracker_test',
)

_engine = create_engine(DATABASE_URL)


# -- run alembic migrations once per test session --


@pytest.fixture(scope='session')
def _run_alembic():
    """Run all migrations against the test database, once."""
    import sys
    from pathlib import Path

    bak = sys.path.copy()
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

    try:
        from alembic.config import Config
        from alembic import command as alembic_command

        alembic_cfg = Config(str(Path(__file__).resolve().parent.parent / 'alembic.ini'))
        alembic_cfg.set_main_option('sqlalchemy.url', DATABASE_URL)
        alembic_command.upgrade(alembic_cfg, 'head')
    finally:
        sys.path = bak

    yield


# -- session per test --


@pytest.fixture()
def db(_run_alembic):
    """One SQLAlchemy session per test (no rollback — tests manage their own state)."""
    SessionLocal = sessionmaker(bind=_engine)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


# -- create a real User row for FK-compliant testing --


@pytest.fixture()
def test_user(db):
    """Create a minimal User + UserProfile and return the user_id (UUID string)."""
    uid = _uuid.uuid4()
    from app.models.user import User, UserProfile

    user = User(
        id=uid,
        email=f'test-{uid}@example.com',
        hashed_password='hashed-not-used-in-tests',
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    profile = UserProfile(
        user_id=user.id,
        weight_unit='LB',
        distance_unit='MI',
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return str(uid)


# -- httpx client with dependency overrides --


@pytest.fixture()
def client(db):
    """TestClient with *db* override so all requests hit the test DB."""
    from app.main import app
    from app.deps import get_db

    def override_get_db():
        return db

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as tc:
        yield tc

    app.dependency_overrides.clear()


# -- auth helpers (produce tokens for a given user_id) --


def _token_for(user_id: str) -> str:
    from app.security import create_access_token

    return create_access_token(subject=user_id)


@pytest.fixture()
def auth_headers(db):
    """Generate a valid Bearer token for a random user ID."""
    user_id = str(_uuid.uuid4())
    token = _token_for(user_id)
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture()
def test_user_auth(client, test_user):
    """Auth headers for the real test-user (FK constraint satisfied)."""
    token = _token_for(test_user)
    return {'Authorization': f'Bearer {token}'}


# -- convenience: create an exercise row in the test DB --


@pytest.fixture()
def create_exercise(db, test_user):
    """Factory that inserts an Exercise record and returns its data dict."""
    from app.models.exercise import Exercise

    def _factory(name: str, tags=None, user_id: str | None = None) -> dict:
        uid = user_id or test_user
        ex = Exercise(
            id=_uuid.uuid4(),
            user_id=_uuid.UUID(uid),
            name=name,
            tags=tags or [],
        )
        db.add(ex)
        db.commit()
        db.refresh(ex)
        return {
            'id': str(ex.id),
            'user_id': str(ex.user_id),
            'name': ex.name,
            'tags': list(ex.tags) if ex.tags else [],
        }

    return _factory
