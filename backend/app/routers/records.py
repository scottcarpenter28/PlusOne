"""Exercise record routes: create and list records."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..crud import (
    get_by_id as crud_get_by_id,
)
from ..deps import get_current_user, get_db
from ..models.exercise import Exercise
from ..models.record import ExerciseRecord
from ..schemas.record import (
    PaginatedRecords,
    RecordCreate,
    RecordRead,
    RecordUpdate,
)

# Cards that signal cardio-related exercises for distance validation
CARDIO_TAGS = {
    'cardio',
    'running',
    'cycling',
    'walking',
    'swimming',
    'row',
    'rowing',
    'hiking',
}

router = APIRouter(
    prefix='/api/exercises/{exercise_id}/records',
    tags=['records'],
)


def _find_cardio(exercise: Exercise) -> bool:
    """Return True if the exercise has any cardio-related tags."""
    return bool(set(exercise.tags or []) & CARDIO_TAGS)


# ------------------------------------------------------------------ #
#  POST                                                               #
# ------------------------------------------------------------------ #


@router.post(
    '',
    response_model=RecordRead,
    status_code=status.HTTP_201_CREATED,
)
def create_record_endpoint(
    exercise_id: UUID,
    body: RecordCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new exercise record for the authenticated user."""

    # --- ownership check on the exercise itself ---
    exercise = crud_get_by_id(db, Exercise, str(exercise_id))
    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Exercise not found',
        )
    if str(exercise.user_id) != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='You do not own this exercise',
        )

    # --- cardio tag → distance required; non-cardio → distance must be null ---
    is_cardio = _find_cardio(exercise)
    if is_cardio and body.distance_unit_used is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='Distance unit is required for cardio exercises',
        )
    if not is_cardio and body.distance_unit_used is not None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='Distance unit should not be set for non-cardio exercises',
        )

    record = ExerciseRecord(
        exercise_id=exercise_id,
        user_id=current_user_id,
        recorded_at=body.recorded_at,
        weight_unit_used=body.weight_unit_used,
        distance_unit_used=body.distance_unit_used,
        sets=[s.model_dump() for s in body.sets],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    # Build response with exercise_name
    return _to_read(record)


# ------------------------------------------------------------------ #
#  GET                                                                #
# ------------------------------------------------------------------ #


@router.get(
    '',
    response_model=PaginatedRecords,
)
def list_records(
    exercise_id: UUID,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    """Return paginated records for this exercise belonging to the current user."""

    # --- ownership check on the exercise ---
    exercise = crud_get_by_id(db, Exercise, str(exercise_id))
    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Exercise not found',
        )

    # --- belt-and-suspenders: ensure records are for current user ---
    records = (
        db.query(ExerciseRecord)
        .filter(
            ExerciseRecord.exercise_id == exercise_id,
            ExerciseRecord.user_id == current_user_id,
        )
        .order_by(ExerciseRecord.recorded_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    # Total count for pagination (scoped to current user)
    total = (
        db.query(ExerciseRecord)
        .filter(
            ExerciseRecord.exercise_id == exercise_id,
            ExerciseRecord.user_id == current_user_id,
        )
        .count()
    )

    # Build pagination links
    links: dict | None = None
    if offset + limit < total:
        links = {
            'next': f'?offset={offset + limit}&limit={limit}',
        }
    if offset > 0:
        prev_offset = max(0, offset - limit)
        links.setdefault('prev', f'?offset={prev_offset}&limit={limit}')  # type: ignore[union-attr]

    return PaginatedRecords(
        items=[_to_read(r) for r in records],
        total=total,
        links=links,
    )


# ------------------------------------------------------------------ #
#  PATCH                                                              #
# ------------------------------------------------------------------ #


@router.patch('/{record_id}', response_model=RecordRead)
def update_record_endpoint(
    exercise_id: UUID,
    record_id: UUID,
    body: RecordUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing exercise record."""

    # --- find record and verify ownership ---
    record = db.get(ExerciseRecord, str(record_id))
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Record not found',
        )
    if str(record.user_id) != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='You do not own this record',
        )

    # --- verify exercise ownership (belt + suspenders) ---
    exercise = crud_get_by_id(db, Exercise, str(exercise_id))
    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Exercise not found',
        )
    if str(exercise.user_id) != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='You do not own this exercise',
        )

    # --- partial update on any optional fields ---
    if body.weight_unit_used is not None or 'weight_unit_used' in body.model_fields_set:
        record.weight_unit_used = body.weight_unit_used
    if 'distance_unit_used' in body.model_fields_set:
        record.distance_unit_used = body.distance_unit_used
    if body.sets is not None or 'sets' in body.model_fields_set:
        record.sets = [s.model_dump() for s in body.sets]

    # --- cardio validation: check the RESULTING state ---
    is_cardio = _find_cardio(exercise)
    if is_cardio and record.distance_unit_used is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='Distance unit is required for cardio exercises',
        )
    if not is_cardio and record.distance_unit_used is not None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='Distance unit should not be set for non-cardio exercises',
        )

    db.commit()
    db.refresh(record)
    return _to_read(record)


# ------------------------------------------------------------------ #
#  DELETE                                                             #
# ------------------------------------------------------------------ #


@router.delete('/{record_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_record_endpoint(
    exercise_id: UUID,
    record_id: UUID,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete an exercise record."""

    # --- find record and verify ownership ---
    record = db.get(ExerciseRecord, str(record_id))
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Record not found',
        )
    if str(record.user_id) != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='You do not own this record',
        )

    db.delete(record)
    db.commit()


# ------------------------------------------------------------------ #
#  Helpers                                                            #
# ------------------------------------------------------------------ #


def _to_read(record: ExerciseRecord) -> RecordRead:
    """Map an ORM record to its Pydantic response model."""
    return RecordRead(
        id=record.id,
        exercise_id=record.exercise_id,
        user_id=record.user_id,
        exercise_name=record.exercise.name if record.exercise else '',
        recorded_at=record.recorded_at,
        weight_unit_used=record.weight_unit_used,
        distance_unit_used=record.distance_unit_used,
        sets=record.sets,
    )
