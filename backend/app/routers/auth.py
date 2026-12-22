"""Auth routes: register, login, me."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..crud import create_record, get_by_id
from ..deps import get_current_user, get_db
from ..schemas.user import (
    ProfileRead,
    ProfileUpdate,
    RegisterResponse,
    UserCreate,
    UserRead,
)
from ..security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

from ..models.user import User, UserProfile

router = APIRouter(prefix='/api/auth', tags=['auth'])


@router.post('/register', response_model=RegisterResponse)
def register(body: UserCreate, db: Session = Depends(get_db)):
    """Register a new user and create a default UserProfile."""
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Email already registered',
        )

    user = create_record(
        db,
        User,
        email=body.email,
        hashed_password=hash_password(body.password),
    )

    # Always create a default profile alongside the user
    create_record(
        db,
        UserProfile,
        user_id=user.id,
        weight_unit='LB',
        distance_unit='MI',
    )

    return RegisterResponse(user=UserRead.model_validate(user), profile_created=True)


@router.post('/login')
def login(body: UserCreate, db: Session = Depends(get_db)):
    """Authenticate a user and return a JWT access token."""
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid email or password',
        )

    token = create_access_token(subject=str(user.id))
    return {'access_token': token, 'token_type': 'bearer'}


@router.get('/me', response_model=UserRead)
def me(current_user_id: str = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return the authenticated user's profile data."""
    user = db.get(User, current_user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='User not found',
        )
    return user
