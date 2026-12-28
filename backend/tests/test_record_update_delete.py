"""Exercise record update/delete endpoints — Step 3 (part 2).

Tests cover:
- PATCH /api/exercises/{exercise_id}/records/{record_id} — edit record
- DELETE /api/exercises/{exercise_id}/records/{record_id} — delete record

Uses PostgreSQL test database via pg_client fixture.
"""

import uuid as _uuid

from tests.db_helpers import auth_for, insert_exercise, insert_record, pg_conn


class TestPatchRecord:
    """Tests for PATCH /api/exercises/{exercise_id}/records/{record_id}."""

    def test_patch_record_valid_sets(self, pg_client):
        """Test #16: Valid sets update returns 200 with new data."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, uid)

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{rid}',
            json={'sets': [{'reps': 12, 'weight': 155.0}]},
            headers=auth,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert len(data['sets']) == 1
        assert data['sets'][0]['reps'] == 12

    def test_patch_record_partial_update_preserves_other_fields(self, pg_client):
        """Test #17: Partial update preserves un-changed fields."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, uid)

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{rid}',
            json={'sets': [{'reps': 8, 'weight': 125.0}]},
            headers=auth,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data['sets'][0]['reps'] == 8
        assert data['weight_unit_used'] == 'LB'

    def test_patch_record_not_found_returns_404(self, pg_client):
        """Test #18: Edit non-existent record returns 404."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{_uuid.uuid4()}',
            json={'sets': [{'reps': 10, 'weight': 135.0}]},
            headers=auth,
        )
        assert resp.status_code == 404

    def test_patch_record_non_owner_returns_403(self, pg_client):
        """Test #19: Edit by non-owner returns 403."""
        owner_uid = _uuid.uuid4()
        uid = _uuid.uuid4()  # different user (the auth token)
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, owner_uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, owner_uid)  # record belongs to owner

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{rid}',
            json={'sets': [{'reps': 12, 'weight': 155.0}]},
            headers=auth,
        )
        assert resp.status_code == 403

    def test_patch_record_cardio_without_distance_returns_422(self, pg_client):
        """Test #20: Cardio exercise with distance_unit_used=null -> 422."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Running', ['cardio'])
            rid = insert_record(conn, eid, uid, distance_unit='MI')

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{rid}',
            json={'distance_unit_used': None},
            headers=auth,
        )
        assert resp.status_code == 422

    def test_patch_record_non_cardio_with_distance_returns_422(self, pg_client):
        """Test #21: Non-cardio exercise with distance_unit_used set -> 422."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, uid)  # distance_unit NULL by default

        resp = pg_client.patch(
            f'/api/exercises/{eid}/records/{rid}',
            json={'distance_unit_used': 'MI'},
            headers=auth,
        )
        assert resp.status_code == 422


class TestDeleteRecord:
    """Tests for DELETE /api/exercises/{exercise_id}/records/{record_id}."""

    def test_delete_record_succeeds(self, pg_client):
        """Test #22: DELETE record returns 204."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, uid)

        resp = pg_client.delete(f'/api/exercises/{eid}/records/{rid}', headers=auth)
        assert resp.status_code == 204

    def test_delete_record_gone_from_list(self, pg_client):
        """Test #23: Record no longer in list after delete."""
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, uid)

        pg_client.delete(f'/api/exercises/{eid}/records/{rid}', headers=auth)

        resp = pg_client.get(f'/api/exercises/{eid}/records', headers=auth)
        assert resp.status_code == 200
        assert len(resp.json()['items']) == 0

    def test_delete_record_non_owner_returns_403(self, pg_client):
        """Test #24: Delete by non-owner returns 403."""
        owner_uid = _uuid.uuid4()
        uid = _uuid.uuid4()
        auth = auth_for(uid)

        with pg_conn() as conn:
            eid = insert_exercise(conn, owner_uid, 'Bench Press', ['chest'])
            rid = insert_record(conn, eid, owner_uid)

        resp = pg_client.delete(f'/api/exercises/{eid}/records/{rid}', headers=auth)
        assert resp.status_code == 403

    def test_delete_record_unauthenticated_returns_401(self, pg_client):
        """Test #25: Unauthenticated DELETE returns 401."""
        resp = pg_client.delete(f'/api/exercises/{_uuid.uuid4()}/records/{_uuid.uuid4()}')
        assert resp.status_code == 401