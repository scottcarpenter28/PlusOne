"""User and UserProfile SQLAlchemy models."""

import uuid as uuid_pkg

from sqlalchemy import Column, DateTime, Enum, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from . import Base


class WeightUnit(str, Enum):
    LB = "LB"
    KG = "KG"


class DistanceUnit(str, Enum):
    MI = "MI"
    KM = "KM"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid_pkg.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    profile = relationship("UserProfile", back_populates="user", uselist=False)


class UserProfile(Base):
    __tablename__ = "user_profiles"

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    weight_unit = Column(Enum(WeightUnit), nullable=False, default=WeightUnit.LB)
    distance_unit = Column(Enum(DistanceUnit), nullable=False, default=DistanceUnit.MI)

    user = relationship("User", back_populates="profile")
