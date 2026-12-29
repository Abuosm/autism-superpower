from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.learner_profile import LearnerProfile
from app.models.caregiver_learner_link import CaregiverLearnerLink
from app.schemas.relationships import (
    CaregiverLinkRequest,
    CaregiverLinkDecision,
)


router = APIRouter(
    prefix="/caregiver-links",
    tags=["Caregiver Management"],
)


def get_role(user: User) -> str:
    return getattr(user.role, "value", user.role)


def require_role(user: User, expected_role: str):
    if get_role(user) != expected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Only {expected_role} accounts can access this resource.",
        )


@router.post("/requests", status_code=status.HTTP_201_CREATED)
def create_caregiver_request(
    request: CaregiverLinkRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Caregiver requests permission to access a learner's profile."""

    require_role(current_user, "caregiver")

    learner = (
        db.query(User)
        .filter(User.email == str(request.learner_email).lower())
        .first()
    )

    if not learner or get_role(learner) != "learner":
        raise HTTPException(
            status_code=404,
            detail="Learner account not found.",
        )

    if learner.id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot request access to your own account.",
        )

    existing = (
        db.query(CaregiverLearnerLink)
        .filter(
            CaregiverLearnerLink.caregiver_id == current_user.id,
            CaregiverLearnerLink.learner_id == learner.id,
        )
        .first()
    )

    if existing and existing.status == "approved":
        raise HTTPException(
            status_code=409,
            detail="You are already linked to this learner.",
        )

    if existing and existing.status == "pending":
        raise HTTPException(
            status_code=409,
            detail="A request is already pending.",
        )

    if existing:
        existing.status = "pending"
        existing.requested_at = datetime.now(timezone.utc)
        existing.responded_at = None
        link = existing
    else:
        link = CaregiverLearnerLink(
            caregiver_id=current_user.id,
            learner_id=learner.id,
            status="pending",
        )
        db.add(link)

    db.commit()
    db.refresh(link)

    return {
        "message": "Caregiver access request submitted. Learner approval is required.",
        "request_id": link.id,
        "status": link.status,
    }


@router.get("/requests")
def get_my_caregiver_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Learner views caregiver requests waiting for approval."""

    require_role(current_user, "learner")

    requests = (
        db.query(CaregiverLearnerLink, User)
        .join(
            User,
            CaregiverLearnerLink.caregiver_id == User.id,
        )
        .filter(
            CaregiverLearnerLink.learner_id == current_user.id,
            CaregiverLearnerLink.status == "pending",
        )
        .all()
    )

    return [
        {
            "request_id": link.id,
            "caregiver_id": caregiver.id,
            "caregiver_name": caregiver.full_name,
            "caregiver_email": caregiver.email,
            "status": link.status,
            "requested_at": link.requested_at,
        }
        for link, caregiver in requests
    ]


@router.patch("/requests/{request_id}")
def respond_to_caregiver_request(
    request_id: int,
    decision: CaregiverLinkDecision,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Learner approves or rejects a caregiver access request."""

    require_role(current_user, "learner")

    link = (
        db.query(CaregiverLearnerLink)
        .filter(
            CaregiverLearnerLink.id == request_id,
            CaregiverLearnerLink.learner_id == current_user.id,
        )
        .first()
    )

    if not link:
        raise HTTPException(
            status_code=404,
            detail="Caregiver request not found.",
        )

    if link.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="This request has already been processed.",
        )

    link.status = decision.decision
    link.responded_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(link)

    return {
        "message": f"Caregiver request {decision.decision}.",
        "request_id": link.id,
        "status": link.status,
    }


@router.get("/my-learners")
def get_linked_learners(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Caregiver views learners who have approved access."""

    require_role(current_user, "caregiver")

    records = (
        db.query(User, LearnerProfile)
        .join(
            CaregiverLearnerLink,
            CaregiverLearnerLink.learner_id == User.id,
        )
        .outerjoin(
            LearnerProfile,
            LearnerProfile.user_id == User.id,
        )
        .filter(
            CaregiverLearnerLink.caregiver_id == current_user.id,
            CaregiverLearnerLink.status == "approved",
        )
        .all()
    )

    return [
        {
            "learner_id": learner.id,
            "full_name": learner.full_name,
            "preferred_name": profile.preferred_name if profile else None,
            "communication_preferences": (
                profile.communication_preferences if profile else None
            ),
            "sensory_preferences": (
                profile.sensory_preferences if profile else None
            ),
            "learning_preferences": (
                profile.learning_preferences if profile else None
            ),
        }
        for learner, profile in records
    ]