"""Tests for CRUD helpers in crud.py."""

import uuid as uuid_pkg
from datetime import datetime, timezone

from app.crud import (
    create_record,
    get_all,
    get_by_id,
)
from tests.conftest import unique_email


class TestCreateRecord:
    def test_creates_and_returns_instance(self, sqlite_session):
        from app.models.user import User

        user = create_record(
            sqlite_session,
            User,
            email=unique_email("create"),
            hashed_password="$2b$12$dummyhash",
        )
        assert user.id is not None
        assert "test" in user.email

    def test_instance_has_default_created_at(self, sqlite_session):
        from app.models.user import User

        user = create_record(
            sqlite_session,
            User,
            email=unique_email("createdat"),
            hashed_password="$2b$12$dummyhash",
        )
        assert user.created_at is not None


class TestGetAll:
    def test_returns_empty_list_when_no_records(self, sqlite_session):
        from app.models.user import User

        results = get_all(sqlite_session, User)
        assert results == []

    def test_returns_all_records(self, sqlite_session):
        from app.models.user import User

        for i in range(3):
            create_record(
                sqlite_session,
                User,
                email=unique_email("getall"),
                hashed_password="$2b$12$dummyhash",
            )

        results = get_all(sqlite_session, User)
        assert len(results) == 3

    def test_respects_limit(self, sqlite_session):
        from app.models.user import User

        for i in range(5):
            create_record(
                sqlite_session,
                User,
                email=unique_email("limit"),
                hashed_password="$2b$12$dummyhash",
            )

        results = get_all(sqlite_session, User, limit=3)
        assert len(results) == 3

    def test_respects_offset(self, sqlite_session):
        from app.models.user import User

        for i in range(5):
            create_record(
                sqlite_session,
                User,
                email=unique_email("offset"),
                hashed_password="$2b$12$dummyhash",
            )

        results = get_all(sqlite_session, User, offset=2, limit=3)
        assert len(results) == 3


class TestGetById:
    def test_returns_record_by_id(self, sqlite_session):
        from app.models.user import User

        user = create_record(
            sqlite_session,
            User,
            email=unique_email("getbyid"),
            hashed_password="$2b$12$dummyhash",
        )
        found = get_by_id(sqlite_session, User, user.id)
        assert found is not None
        assert "test" in found.email

    def test_returns_none_for_missing_uuid(self, sqlite_session):
        from app.models.user import User

        fake_uuid = uuid_pkg.uuid4()
        found = get_by_id(sqlite_session, User, fake_uuid)
        assert found is None


# The exercise-specific CRUD tests (create_exercise, get_exercises_for_user, etc.)
# require proper UUID foreign keys between tables. These are tested against the real
# PostgreSQL database via docker-compose.test.yml integration tests.
