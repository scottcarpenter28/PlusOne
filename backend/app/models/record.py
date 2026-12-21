"""ExerciseRecord SQLAlchemy model."""

import uuid as uuid_pkg
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID, ENUM as PGEnum
from sqlalchemy.orm import relationship

from . import Base
from .user import DistanceUnit, WeightUnit


class ExerciseRecord(Base):
    __tablename__ = "exercise_records"

    id = Column(
        PGUUID(as_uuid=True),
        primary_key=True,
        default=uuid_pkg.uuid4,
    )
    exercise_id = Column(
        PGUUID(as_uuid=True),
        ForeignKey("exercises.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = Column(
        PGUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    recorded_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    weight_unit_used = Column(
        PGEnum(WeightUnit.LB.value, WeightUnit.KG.value, name="weightunit", native_enum=True),
        nullable=False,
    )
    distance_unit_used = Column(
        PGEnum(DistanceUnit.MI.value, DistanceUnit.KM.value, name="distanceunit", native_enum=True),
        nullable=True,
    )
    sets = Column(JSONB, nullable=False)

    exercise = relationship("Exercise", back_populates="records")
