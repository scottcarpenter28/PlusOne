"""CRUD helper functions (generic repo-style)."""

from typing import Any


def create_record(
    session: Any,
    model: type,
    commit: bool = True,
    **kwargs: Any,
) -> Any:
    """Create a new ORM record and optionally commit."""
    instance = model(**kwargs)
    session.add(instance)
    if commit:
        session.commit()
        session.refresh(instance)
    return instance


def get_all(
    session: Any,
    model: type,
    *,
    offset: int = 0,
    limit: int = 100,
) -> list:
    """Return a paginated list of ORM records."""
    return session.query(model).offset(offset).limit(limit).all()


def get_by_id(
    session: Any,
    model: type,
    record_id: str,
) -> Any | None:
    """Return a single ORM record by primary key, or None."""
    return session.get(model, record_id)


# -- exercise helpers --


def create_exercise(
    session: Any,
    name: str,
    user_id: str,
    tags: list[str] | None = None,
    commit: bool = True,
) -> Any:
    """Create an exercise record, returning the ORM instance."""
    from app.models.exercise import Exercise

    # Enforce unique (user_id, name) — duplicate rejection per user
    existing = (
        session.query(Exercise).filter(Exercise.user_id == user_id, Exercise.name == name).first()
    )
    if existing:
        return None  # signal duplicate

    instance = Exercise(user_id=user_id, name=name, tags=tags or [])
    session.add(instance)
    if commit:
        session.commit()
        session.refresh(instance)
    return instance


def get_exercises_for_user(
    session: Any,
    user_id: str,
    *,
    offset: int = 0,
    limit: int = 100,
    include_deleted: bool = True,
) -> list:
    """Return exercises for a user, ordered by created_at descending."""
    from app.models.exercise import Exercise

    query = session.query(Exercise).filter(Exercise.user_id == user_id)
    if not include_deleted:
        query = query.filter(Exercise.deleted == False)  # noqa: E712
    return (
        query
        .order_by(Exercise.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


# -- record helpers --


def get_records_for_exercise_and_user(
    session: Any,
    exercise_id: str,
    user_id: str,
    *,
    offset: int = 0,
    limit: int = 100,
) -> list:
    """Return records for a specific exercise that belong to the given user."""
    from app.models.record import ExerciseRecord

    return (
        session.query(ExerciseRecord)
        .filter(
            ExerciseRecord.exercise_id == exercise_id,
            ExerciseRecord.user_id == user_id,
        )
        .order_by(ExerciseRecord.recorded_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def count_records_for_exercise_and_user(
    session: Any,
    exercise_id: str,
    user_id: str,
) -> int:
    """Return total record count for a specific exercise belonging to a user."""
    from app.models.record import ExerciseRecord

    return (
        session.query(ExerciseRecord)
        .filter(
            ExerciseRecord.exercise_id == exercise_id,
            ExerciseRecord.user_id == user_id,
        )
        .count()
    )
