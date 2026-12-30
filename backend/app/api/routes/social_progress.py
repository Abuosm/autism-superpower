from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.activity_registry import SOCIAL_SCENARIO_IDS
from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.social_scenario_progress import SocialScenarioProgress
from app.models.user import User
from app.schemas.social_progress import (
    SocialScenarioProgressListResponse,
    SocialScenarioProgressResponse,
    SocialScenarioProgressUpdate,
)


router = APIRouter(
    prefix="/social-progress",
    tags=["Social Practice Town Progress"],
)

learner_required = require_roles("learner")

VALID_SCENARIO_IDS = SOCIAL_SCENARIO_IDS

# VALID_SCENARIO_IDS = {
#     "class-question",
#     "class-noise",
#     "class-group",
#     "cafe-order",
#     "cafe-menu",
#     "cafe-wait",
#     "park-play",
#     "park-space",
#     "park-break",
#     "shop-item",
#     "shop-change",
#     "shop-queue",
# }


def validate_scenario_id(scenario_id: str):
    if scenario_id not in VALID_SCENARIO_IDS:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Social practice scenario not found.",
        )


@router.get(
    "/",
    response_model=SocialScenarioProgressListResponse,
)
def get_my_social_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    records = (
        db.query(SocialScenarioProgress)
        .filter(
            SocialScenarioProgress.learner_id == current_user.id
        )
        .order_by(
            SocialScenarioProgress.updated_at.desc()
        )
        .all()
    )

    return {
        "total": len(records),
        "progress": records,
    }


@router.get(
    "/{scenario_id}",
    response_model=SocialScenarioProgressResponse,
)
def get_scenario_progress(
    scenario_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    validate_scenario_id(scenario_id)

    record = (
        db.query(SocialScenarioProgress)
        .filter(
            SocialScenarioProgress.learner_id == current_user.id,
            SocialScenarioProgress.scenario_id == scenario_id,
        )
        .first()
    )

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Progress record not found for this scenario.",
        )

    return record


@router.put(
    "/{scenario_id}",
    response_model=SocialScenarioProgressResponse,
)
def update_scenario_progress(
    scenario_id: str,
    payload: SocialScenarioProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    validate_scenario_id(scenario_id)

    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one progress field to update.",
        )

    for field in ("is_completed", "is_bookmarked"):
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field} cannot be null.",
            )

    record = (
        db.query(SocialScenarioProgress)
        .filter(
            SocialScenarioProgress.learner_id == current_user.id,
            SocialScenarioProgress.scenario_id == scenario_id,
        )
        .first()
    )

    if record is None:
        record = SocialScenarioProgress(
            learner_id=current_user.id,
            scenario_id=scenario_id,
            is_completed=False,
            is_bookmarked=False,
        )

        db.add(record)

    if "selected_choice_id" in updates:
        record.selected_choice_id = updates["selected_choice_id"]

    if "is_completed" in updates:
        record.is_completed = updates["is_completed"]

        if updates["is_completed"]:
            record.completed_at = datetime.now(timezone.utc)
        else:
            record.completed_at = None

    if "is_bookmarked" in updates:
        record.is_bookmarked = updates["is_bookmarked"]

    try:
        db.commit()
        db.refresh(record)

    except Exception:
        db.rollback()
        raise

    return record