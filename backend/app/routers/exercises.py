"""Exercise routes: list and create exercises."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..crud import create_exercise, get_exercises_for_user
from ..deps import get_current_user, get_db
from ..schemas.exercise import ExerciseCreate, ExerciseRead
from ..models.exercise import Exercise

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


@router.get('', response_model=list[ExerciseRead])
def list_exercises(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all exercises for the authenticated user, newest first."""
    items = get_exercises_for_user(db, current_user_id)
    return items
