from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.learner_profile import LearnerProfile
from app.schemas.learner import (
    LearnerProfileResponse,
    LearnerProfileUpdate,
    LearnerPreferencesResponse,
    LearnerPreferencesUpdate,
)


router = APIRouter(
    prefix="/learners",
    tags=["Learner Profiles"],
)


def require_learner(current_user: User) -> None:
    """Allow access only to accounts with the learner role."""

    role = getattr(current_user.role, "value", current_user.role)

    if role != "learner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only learner accounts can access this resource.",
        )


def get_profile_or_404(
    db: Session,
    user_id: int,
) -> LearnerProfile:
    """Find the profile belonging to the authenticated learner."""

    profile = (
        db.query(LearnerProfile)
        .filter(LearnerProfile.user_id == user_id)
        .first()
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learner profile not found.",
        )

    return profile


@router.get(
    "/profile",
    response_model=LearnerProfileResponse,
)
def get_learner_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the authenticated learner's complete profile."""

    require_learner(current_user)

    return get_profile_or_404(db, current_user.id)


@router.put(
    "/profile",
    response_model=LearnerProfileResponse,
)
def update_learner_profile(
    profile_data: LearnerProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update the authenticated learner's profile and preferences."""

    require_learner(current_user)

    profile = get_profile_or_404(db, current_user.id)

    update_data = profile_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update.",
        )

    for field, value in update_data.items():
        setattr(profile, field, value)

    try:
        db.commit()
        db.refresh(profile)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update learner profile.",
        )

    return profile


@router.get(
    "/preferences",
    response_model=LearnerPreferencesResponse,
)
def get_learner_preferences(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the authenticated learner's preference settings."""

    require_learner(current_user)

    profile = get_profile_or_404(db, current_user.id)

    return profile


@router.put(
    "/preferences",
    response_model=LearnerPreferencesResponse,
)
def update_learner_preferences(
    preferences: LearnerPreferencesUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update the authenticated learner's preference settings."""

    require_learner(current_user)

    profile = get_profile_or_404(db, current_user.id)

    update_data = preferences.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one preference to update.",
        )

    for field, value in update_data.items():
        setattr(profile, field, value)

    try:
        db.commit()
        db.refresh(profile)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update learner preferences.",
        )

    return profile