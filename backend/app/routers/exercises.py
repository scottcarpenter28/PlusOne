"""Exercise routes: list and create exercises."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..crud import create_exercise, get_exercises_for_user
from ..deps import get_current_user, get_db
from ..schemas.exercise import ExerciseCreate, ExerciseRead, ExerciseListItem
from ..models.exercise import Exercise
from ..models.record import ExerciseRecord

router = APIRouter(prefix='/api/exercises', tags=['exercises'])


@router.post('', response_model=ExerciseRead, status_code=status.HTTP_201_CREATED)
def create_exercise_endpoint(
    body: ExerciseCreate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new exercise for the authenticated user."""
    result = create_exercise(db, name=body.name, user_id=current_user_id, tags=body.tags)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='An exercise with that name already exists for your account',
        )
    return result


@router.get('', response_model=list[ExerciseListItem])
def list_exercises(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all exercises for the authenticated user, newest first, with recent record summary."""
    items = get_exercises_for_user(db, current_user_id)

    result = []
    for exercise in items:
        # Fetch last 30 records ordered by date descending
        recent_records = (
            db.query(ExerciseRecord)
            .filter(
                ExerciseRecord.exercise_id == exercise.id,
            )
            .order_by(ExerciseRecord.recorded_at.desc())
            .limit(30)
            .all()
        )

        result.append({
            'id': exercise.id,
            'user_id': exercise.user_id,
            'name': exercise.name,
            'tags': exercise.tags,
            'created_at': exercise.created_at,
            'recent_records': [
                {
                    'date': rec.recorded_at.strftime('%Y-%m-%d'),
                    'weight': max((s['weight'] for s in rec.sets), default=None),
                    'weight_unit': rec.weight_unit_used.value,
                }
                for rec in sorted(recent_records, key=lambda r: r.recorded_at)
            ],
        })

    return result
