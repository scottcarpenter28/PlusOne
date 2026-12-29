"""Shared PostgreSQL test-database helpers.

The test database URL is driven by the ``TEST_DATABASE_URL`` environment
variable so both workflows work without code changes:

- Local pytest runs: defaults to a database on ``localhost:5432``
  (create it with ``make test-db``).
- ``make test-backend`` (docker-compose.test.yml): the compose file sets
  ``TEST_DATABASE_URL`` to point at the ``postgres-test`` service.

Table schemas are provisioned automatically on first use by the ``pg_client``
fixture (``Base.metadata.create_all``).
"""

import json
import os
import uuid

from sqlalchemy import create_engine, text

PG_TEST_DATABASE_URL = os.environ.get(
    'TEST_DATABASE_URL',
    'postgresql+psycopg2://postgres:postgres@localhost:5432/fitness_tracker_test',
)


def pg_conn():
    """Open a raw connection to the PostgreSQL test database."""
    return create_engine(PG_TEST_DATABASE_URL).connect()


def ensure_user(conn, user_id):
    """Ensure a user and profile exist for the given UUID."""
    uid_str = str(user_id)
    conn.execute(text("""
        INSERT INTO users (id, email, hashed_password)
        VALUES (:uid, :email, 'x')
        ON CONFLICT DO NOTHING
    """), {'uid': uid_str, 'email': f'test-{uid_str[:8]}@test.com'})
    conn.execute(text("""
        INSERT INTO user_profiles (user_id, weight_unit, distance_unit)
        VALUES (:uid, 'LB', 'MI')
        ON CONFLICT DO NOTHING
    """), {'uid': uid_str})
    conn.commit()


def insert_exercise(conn, user_id, name, tags=None):
    """Insert an exercise row (creating the user first). Returns the exercise id."""
    ensure_user(conn, user_id)

    eid = uuid.uuid4()
    conn.execute(text("""
        INSERT INTO exercises (id, user_id, name, tags, deleted, created_at)
        VALUES (:eid, :uid, :name, CAST(:tags AS jsonb), false, now())
    """), {'eid': eid, 'uid': str(user_id), 'name': name, 'tags': json.dumps(tags or [])})
    conn.commit()
    return eid


def insert_record(conn, exercise_id, user_id, weight_unit='LB', distance_unit=None):
    """Insert an exercise_record row. Returns the record id."""
    rid = uuid.uuid4()
    sets_json = json.dumps([{'reps': 10, 'weight': 135.0}])
    conn.execute(text("""
        INSERT INTO exercise_records (id, exercise_id, user_id, recorded_at,
            weight_unit_used, distance_unit_used, sets)
        VALUES (:rid, :eid, :uid, now(), :wu, :du, CAST(:sets AS jsonb))
    """), {'rid': rid, 'eid': str(exercise_id), 'uid': str(user_id),
           'wu': weight_unit, 'du': distance_unit, 'sets': sets_json})
    conn.commit()
    return rid


def auth_for(user_id):
    """Return auth headers for a JWT whose subject is ``user_id``."""
    from app.security import create_access_token

    return {'Authorization': f'Bearer {create_access_token(subject=str(user_id))}'}