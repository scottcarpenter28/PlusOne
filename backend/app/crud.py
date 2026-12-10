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
    return (
        session.query(model)
        .offset(offset)
        .limit(limit)
        .all()
    )


def get_by_id(
    session: Any,
    model: type,
    record_id: str,
) -> Any | None:
    """Return a single ORM record by primary key, or None."""
    return session.get(model, record_id)
