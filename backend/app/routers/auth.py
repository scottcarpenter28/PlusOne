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
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_refresh_token,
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
    """Authenticate a user and return access + refresh tokens."""
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid email or password',
        )

    access_token = create_access_token(subject=str(user.id))
    refresh_token = generate_refresh_token()
    user.refresh_token = hash_refresh_token(refresh_token)
    db.commit()
    db.refresh(user)

    return {
        'access_token': access_token,
        'refresh_token': refresh_token,
        'token_type': 'bearer',
    }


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


@router.post('/refresh')
def refresh(body: dict, db: Session = Depends(get_db)):
    """Exchange a valid refresh token for a new access token."""
    stored_refresh_token = body.get('refresh_token') or body.get('refreshToken')
    if not stored_refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Refresh token is required',
        )

    # Find user whose refresh token hash matches the provided token
    # (refresh tokens are hashed in DB so we can't look up directly)
    user = None
    for u in db.query(User).filter(User.refresh_token != None).all():
        if verify_refresh_token(u.refresh_token, stored_refresh_token):
            user = u
            break

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid refresh token',
        )

    # Rotate the refresh token (issue a new one each time) for security
    new_refresh = generate_refresh_token()
    user.refresh_token = hash_refresh_token(new_refresh)
    db.commit()

    new_access_token = create_access_token(subject=str(user.id))
    return {
        'access_token': new_access_token,
        'refresh_token': new_refresh,
        'token_type': 'bearer',
    }
