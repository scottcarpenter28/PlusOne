"""Pydantic schemas for Exercise."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ExerciseCreate(BaseModel):
    """Request payload for creating an exercise."""

    name: str
    tags: list[str] = []


class ExerciseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    tags: list[str]
    created_at: datetime
