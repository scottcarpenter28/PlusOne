"""Pydantic schemas for ExerciseRecord."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from ..models.user import DistanceUnit, WeightUnit


class SetInput(BaseModel):
    """A single set payload — strict validation on both fields."""

    reps: int = Field(ge=0)
    weight: float = Field(ge=0.0)


class RecordCreate(BaseModel):
    """Request payload for creating an exercise record."""

    exercise_id: UUID
    recorded_at: datetime | None = None
    weight_unit_used: WeightUnit
    distance_unit_used: DistanceUnit | None = None
    sets: list[SetInput] = Field(min_length=1)


class RecordRead(BaseModel):
    """Response shape for a completed record."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    exercise_id: UUID
    user_id: UUID
    exercise_name: str
    recorded_at: datetime
    weight_unit_used: WeightUnit
    distance_unit_used: DistanceUnit | None
    sets: list[dict]


class PaginatedRecords(BaseModel):
    """Paginated record response with links."""

    items: list[RecordRead]
    total: int
    links: dict | None = None  # filled in the endpoint layer


class RecordUpdate(BaseModel):
    """Request payload for updating an exercise record."""

    weight_unit_used: Optional[WeightUnit] = None
    distance_unit_used: Optional[DistanceUnit] = None
    sets: Optional[list[SetInput]] = None

    model_config = ConfigDict(extra='forbid')
