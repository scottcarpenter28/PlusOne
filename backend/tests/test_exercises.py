"""Exercise endpoints — Milestone C (Steps 11 + 12).

Tests verify observable behavior at the HTTP interface:
- Auth enforcement on every endpoint
- Exercise creation via POST /api/exercises
- Duplicate rejection (same user, same name)
- Exercise listing via GET /api/exercises
"""

import uuid as _uuid
import time


# -- auth enforcement --


def test_unauthenticated_post_exercise_returns_401(client):
    """A request without a token is rejected."""
    resp = client.post("/api/exercises", json={"name": "Bench Press"})
    assert resp.status_code == 401


def test_unauthenticated_get_exercises_returns_401(client):
    """Listing exercises requires auth."""
    resp = client.get("/api/exercises")
    assert resp.status_code == 401


# -- POST /api/exercises --


def test_create_exercise(client, test_user_auth):
    """An authenticated user can create an exercise with name and tags."""
    resp = client.post(
        "/api/exercises",
        json={"name": "Bench Press", "tags": ["chest", "compound"]},
        headers=test_user_auth,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Bench Press"
    assert data["tags"] == ["chest", "compound"]
    assert "id" in data
    assert "created_at" in data


def test_create_exercise_without_tags(client, test_user_auth):
    """Tags are optional; omitting them produces an empty list."""
    resp = client.post(
        "/api/exercises",
        json={"name": "Squat"},
        headers=test_user_auth,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Squat"
    assert data["tags"] == []


def test_create_duplicate_exercise_rejected(client, test_user_auth):
    """A user cannot create two exercises with the same name."""
    client.post(
        "/api/exercises",
        json={"name": "Bench Press"},
        headers=test_user_auth,
    )
    resp = client.post(
        "/api/exercises",
        json={"name": "Bench Press"},
        headers=test_user_auth,
    )
    assert resp.status_code == 409


def test_different_users_can_have_same_name(client, db):
    """A different user can create an exercise with the same name."""
    from app.security import create_access_token
    from app.models.user import User, UserProfile

    uid_a = str(_uuid.uuid4())
    uid_b = str(_uuid.uuid4())

    # Create both users in test DB (FK constraint)
    for uid in (uid_a, uid_b):
        user = User(id=_uuid.UUID(uid), email=f"user-{uid}@example.com", hashed_password="x")
        db.add(user)
        profile = UserProfile(user_id=user.id, weight_unit="LB", distance_unit="MI")
        db.add(profile)
    db.commit()

    headers_a = {"Authorization": f"Bearer {create_access_token(subject=uid_a)}"}
    headers_b = {"Authorization": f"Bearer {create_access_token(subject=uid_b)}"}

    client.post("/api/exercises", json={"name": "Bench Press"}, headers=headers_a)

    resp = client.post("/api/exercises", json={"name": "Bench Press"}, headers=headers_b)
    assert resp.status_code == 201


# -- GET /api/exercises --


def test_get_exercises_empty_list(client, test_user_auth):
    """When the user has no exercises the response is an empty list."""
    resp = client.get("/api/exercises", headers=test_user_auth)
    assert resp.status_code == 200
    assert resp.json() == []


def test_get_exercises_returns_created_exercises(client, create_exercise, test_user_auth):
    """POSTed exercises appear in the list for the same user."""
    create_exercise(name="Bench Press", tags=["chest"])
    resp = client.get("/api/exercises", headers=test_user_auth)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["name"] == "Bench Press"


def test_get_exercises_ordered_desc_by_created_at(client, create_exercise, test_user_auth):
    """Exercises are returned newest-first."""
    create_exercise(name="Squat")
    time.sleep(0.01)  # tiny gap so created_at differs on the server side
    create_exercise(name="Bench Press")

    resp = client.get("/api/exercises", headers=test_user_auth)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    # Verify ordering: "Bench Press" was created last → should be first
    assert data[0]["name"] == "Bench Press"
    assert data[1]["name"] == "Squat"
