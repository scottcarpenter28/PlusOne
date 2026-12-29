"""Exercise SQLAlchemy model."""

import uuid as uuid_pkg
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import relationship

from . import Base


class Exercise(Base):
    __tablename__ = 'exercises'

    id = Column(
        PGUUID(as_uuid=True),
        primary_key=True,
        default=uuid_pkg.uuid4,
    )
    user_id = Column(
        PGUUID(as_uuid=True),
        ForeignKey('users.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    name = Column(String(500), nullable=False)
    tags = Column(JSONB, nullable=False, server_default='[]')
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    deleted = Column(
        Boolean,
        nullable=False,
        server_default='false',
    )
    updated_at = Column(DateTime(timezone=True), nullable=True)

    records = relationship('ExerciseRecord', back_populates='exercise', lazy='dynamic')
