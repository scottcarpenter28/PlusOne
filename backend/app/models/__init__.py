"""Shared SQLAlchemy Base model."""

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


# Custom constraint naming convention so migrations produce predictable names
metadata = MetaData()
metadata.naming_convention = {
    'ix': 'ix_%(column_0_label)s',
    'uq': 'uq_%(table_name)s_%(column_0_name)s',
    'ck': 'ck_%(table_name)s_%(constraint_name)s',
    'fk': 'fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s',
    'pk': 'pk_%(table_name)s',
}

# Import models so Alembic's autogenerate can detect them.
# Each model class must be imported at least once for inspect_base to find its __table__.
from app.models.user import User, UserProfile  # noqa: F401, E402
from app.models.exercise import Exercise  # noqa: F401, E402
from app.models.record import ExerciseRecord  # noqa: F401, E402
