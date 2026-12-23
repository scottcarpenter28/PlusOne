"""Exercise update/delete endpoints — Step 3 (part 1).

Tests cover:
- PATCH /api/exercises/{id} — edit tags
- DELETE /api/exercises/{id} — soft-delete with cascade count  
- GET /api/exercises?include_deleted=False — filter deleted out

Uses PostgreSQL test database via pg_client fixture.
"""

import json

import uuid as _uuid

from sqlalchemy import create_engine, text


# Helper to get a connection to the PG test DB
def _pg_conn():
    return create_engine(
        'postgresql+psycopg2://postgres:postgres@localhost:5432/fitness_tracker_test'
    ).connect()


def _insert_exercise(conn, user_id, name, tags=None):
    """Insert an exercise row into the PG test DB (creates user if needed)."""
    # Create the user first (FK constraint)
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

    eid = _uuid.uuid4()
    conn.execute(text("""
        INSERT INTO exercises (id, user_id, name, tags, deleted, created_at)
        VALUES (:eid, :uid, :name, CAST(:tags AS jsonb), false, now())
    """), {'eid': eid, 'uid': uid_str, 'name': name, 'tags': json.dumps(tags or [])})
    conn.commit()
    return eid


class TestPatchExercise:
    """Tests for PATCH /api/exercises/{id}."""

    def test_patch_exercise_valid_tags(self, pg_client):
        """Test #1: Valid tags update returns 200 with new tags."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])

        resp = pg_client.patch(
            f'/api/exercises/{eid}',
            json={'tags': ['chest', 'shoulders']},
            headers=auth,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert set(data['tags']) == {'chest', 'shoulders'}

    def test_patch_exercise_empty_tags_clears_them(self, pg_client):
        """Test #2: Empty array clears all tags."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Squat', ['legs', 'compound'])

        resp = pg_client.patch(
            f'/api/exercises/{eid}',
            json={'tags': []},
            headers=auth,
        )
        assert resp.status_code == 200
        assert resp.json()['tags'] == []

    def test_patch_exercise_on_deleted_returns_404(self, pg_client):
        """Test #3: PATCH on a deleted exercise returns 404."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Deadlift', ['back'])
            # Mark deleted directly
            conn.execute(text("UPDATE exercises SET deleted = true WHERE id = :eid"),
                         {'eid': str(eid)})
            conn.commit()

        resp = pg_client.patch(
            f'/api/exercises/{eid}',
            json={'tags': ['legs']},
            headers=auth,
        )
        assert resp.status_code == 404

    def test_patch_exercise_non_owner_returns_403(self, pg_client):
        """Test #4: PATCH by non-owner returns 403."""
        from app.security import create_access_token

        uid = _uuid.uuid4()          # the auth token user
        owner_uid = _uuid.uuid4()    # the exercise owner
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, owner_uid, 'Bench Press', ['chest'])

        resp = pg_client.patch(
            f'/api/exercises/{eid}',
            json={'tags': ['shoulders']},
            headers=auth,
        )
        assert resp.status_code == 403

    def test_patch_exercise_unauthenticated_returns_401(self, pg_client):
        """Test #5: Unauthenticated PATCH returns 401."""
        with _pg_conn() as conn:
            eid = _insert_exercise(conn, _uuid.uuid4(), 'Bench Press', ['chest'])

        resp = pg_client.patch(f'/api/exercises/{eid}', json={'tags': ['shoulders']})
        assert resp.status_code == 401

    def test_patch_exercise_extra_field_returns_422(self, pg_client):
        """Test #6: Body with unknown fields returns 422."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])

        resp = pg_client.patch(
            f'/api/exercises/{eid}',
            json={'tags': ['shoulders'], 'name': 'Overhead Press'},
            headers=auth,
        )
        assert resp.status_code == 422


class TestDeleteExercise:
    """Tests for DELETE /api/exercises/{id}."""

    def test_delete_exercise_no_records(self, pg_client):
        """Test #7: Delete with 0 records returns deleted_count=0."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])

        resp = pg_client.delete(f'/api/exercises/{eid}', headers=auth)
        assert resp.status_code == 200
        assert resp.json()['deleted_count'] == 0

    def test_delete_exercise_with_records(self, pg_client):
        """Test #8: Delete returns correct dependent record count."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])
            for i in range(3):
                rid = _uuid.uuid4()
                sets_json = json.dumps([{'reps': 10, 'weight': 135.0}])
                conn.execute(text("""
                    INSERT INTO exercise_records (id, exercise_id, user_id, recorded_at,
                        weight_unit_used, distance_unit_used, sets)
                    VALUES (:rid, :eid, :uid, now(), 'LB', NULL, CAST(:sets AS jsonb))
                """), {'rid': rid, 'eid': str(eid), 'uid': str(uid), 'sets': sets_json})
            conn.commit()

        resp = pg_client.delete(f'/api/exercises/{eid}', headers=auth)
        assert resp.status_code == 200
        assert resp.json()['deleted_count'] == 3

    def test_delete_exercise_marks_deleted(self, pg_client):
        """Test #9: Exercise is marked deleted=True after delete."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])

        pg_client.delete(f'/api/exercises/{eid}', headers=auth)

        # Verify on PG directly
        with _pg_conn() as vconn:
            r = vconn.execute(text("SELECT deleted FROM exercises WHERE id = :eid"), {'eid': str(eid)})
            assert r.fetchone()[0] is True

    def test_delete_exercise_excluded_from_default_list(self, pg_client):
        """Test #10: Deleted exercise no longer in default GET list."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])
            conn.execute(text("UPDATE exercises SET deleted = true WHERE id = :eid"),
                         {'eid': str(eid)})
            conn.commit()

        resp = pg_client.get('/api/exercises', headers=auth)
        assert resp.status_code == 200
        assert 'Bench Press' not in [e['name'] for e in resp.json()]

    def test_delete_exercise_non_owner_returns_403(self, pg_client):
        """Test #11: DELETE by non-owner returns 403."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        owner_uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, owner_uid, 'Bench Press', ['chest'])

        resp = pg_client.delete(f'/api/exercises/{eid}', headers=auth)
        assert resp.status_code == 403

    def test_delete_exercise_unauthenticated_returns_401(self, pg_client):
        """Test #12: Unauthenticated DELETE returns 401."""
        with _pg_conn() as conn:
            eid = _insert_exercise(conn, _uuid.uuid4(), 'Bench Press', ['chest'])

        resp = pg_client.delete(f'/api/exercises/{eid}')
        assert resp.status_code == 401

    def test_delete_exercise_not_found_returns_404(self, pg_client):
        """Test #13: DELETE on non-existent ID returns 404."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        resp = pg_client.delete(f'/api/exercises/{_uuid.uuid4()}', headers=auth)
        assert resp.status_code == 404


class TestGetExercisesFiltering:
    """Tests for GET /api/exercises deleted filtering."""

    def test_excludes_deleted_default(self, pg_client):
        """Test #14: Default list excludes deleted exercises."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])
            conn.execute(text("UPDATE exercises SET deleted = true WHERE id = :eid"),
                         {'eid': str(eid)})
            conn.commit()

        resp = pg_client.get('/api/exercises', headers=auth)
        assert resp.status_code == 200
        names = [e['name'] for e in resp.json()]
        assert 'Bench Press' not in names

    def test_includes_deleted_when_flag_true(self, pg_client):
        """Test #15: include_deleted=true includes deleted exercises."""
        from app.security import create_access_token

        uid = _uuid.uuid4()
        auth = {'Authorization': f'Bearer {create_access_token(subject=str(uid))}'}

        with _pg_conn() as conn:
            eid = _insert_exercise(conn, uid, 'Bench Press', ['chest'])
            conn.execute(text("UPDATE exercises SET deleted = true WHERE id = :eid"),
                         {'eid': str(eid)})
            conn.commit()

        resp = pg_client.get('/api/exercises?include_deleted=true', headers=auth)
        assert resp.status_code == 200
        names = [e['name'] for e in resp.json()]
        assert 'Bench Press' in names
