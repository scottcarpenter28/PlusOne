"""Pydantic schemas for User and UserProfile."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

# -- User schemas --


class UserCreate(BaseModel):
    email: str
    password: str


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    created_at: datetime


# -- Profile schemas --


class ProfileUpdate(BaseModel):
    weight_unit: str | None = None
    distance_unit: str | None = None


class ProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    weight_unit: str
    distance_unit: str


# Schema returned by register (includes user + indicates profile status)
class RegisterResponse(BaseModel):
    """Payload returned after a successful registration."""

    user: UserRead
    profile_created: bool = False
