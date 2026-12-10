"""User-profile routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..deps import get_current_user, get_db
from ..models.user import UserProfile
from ..schemas.user import ProfileRead, ProfileUpdate

router = APIRouter(prefix="/api/user", tags=["user"])


@router.get("/profile", response_model=ProfileRead)
def get_profile(
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the authenticated user's profile."""
    profile = (
        db.query(UserProfile)
        .filter(UserProfile.user_id == current_user_id)
        .first()
    )
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )
    return profile


@router.post("/profile", response_model=ProfileRead)
def update_profile(
    body: ProfileUpdate,
    current_user_id: str = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or update the authenticated user's profile preferences."""
    profile = (
        db.query(UserProfile)
        .filter(UserProfile.user_id == current_user_id)
        .first()
    )

    if not profile:
        # Fallback: create a brand-new profile row when one doesn't exist yet
        profile = UserProfile(
            user_id=current_user_id,
            weight_unit=body.weight_unit or "LB",
            distance_unit=body.distance_unit or "MI",
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)

    # Update existing profile (only fields that are set)
    if body.weight_unit is not None:
        profile.weight_unit = body.weight_unit
    if body.distance_unit is not None:
        profile.distance_unit = body.distance_unit

    db.commit()
    db.refresh(profile)
    return profile
