"""Test fixtures for backend tests."""

import uuid
from typing import Generator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# SQLite in-memory engine — creates a fresh DB per test function
TEST_DATABASE_URL = "sqlite:///:memory:"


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


def unique_email(base: str = "test") -> str:
    """Generate a unique email to avoid UNIQUE constraint failures between tests."""
    return f"{base}-{uuid.uuid4().hex[:8]}@test.com"
