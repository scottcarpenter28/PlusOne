"""Pydantic schemas for Exercise."""

from datetime import datetime
from typing import List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ExerciseCreate(BaseModel):
    """Request payload for creating an exercise."""

    name: str
    tags: list[str] = []


class RecentRecord(BaseModel):
    """Single record snapshot for inline card charts."""

    date: str
    weight: Optional[float]
    weight_unit: Literal['LB', 'KG']


class ExerciseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    tags: list[str]
    created_at: datetime


class ExerciseUpdate(BaseModel):
    """Request payload for updating an exercise."""

    tags: Optional[list[str]] = None

    model_config = ConfigDict(extra='forbid')


class ExerciseListItem(BaseModel):
    """Exercise with a small recent-records summary for dashboard cards."""

    id: UUID
    user_id: UUID
    name: str
    tags: list[str]
    created_at: datetime
    recent_records: List[RecentRecord] = []
