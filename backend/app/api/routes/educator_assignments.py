from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.learner_profile import LearnerProfile
from app.models.educator_learner_assignment import EducatorLearnerAssignment
from app.schemas.relationships import EducatorAssignmentRequest


router = APIRouter(
    prefix="/educator-assignments",
    tags=["Educator Management"],
)


def get_role(user: User) -> str:
    return getattr(user.role, "value", user.role)


def require_role(user: User, expected_role: str):
    if get_role(user) != expected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Only {expected_role} accounts can access this resource.",
        )


@router.post("/", status_code=status.HTTP_201_CREATED)
def assign_educator(
    request: EducatorAssignmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin assigns an educator to a learner."""

    require_role(current_user, "admin")

    educator = (
        db.query(User)
        .filter(User.email == str(request.educator_email).lower())
        .first()
    )

    learner = (
        db.query(User)
        .filter(User.email == str(request.learner_email).lower())
        .first()
    )

    if not educator or get_role(educator) != "educator":
        raise HTTPException(
            status_code=404,
            detail="Educator account not found.",
        )

    if not learner or get_role(learner) != "learner":
        raise HTTPException(
            status_code=404,
            detail="Learner account not found.",
        )

    existing = (
        db.query(EducatorLearnerAssignment)
        .filter(
            EducatorLearnerAssignment.educator_id == educator.id,
            EducatorLearnerAssignment.learner_id == learner.id,
        )
        .first()
    )

    if existing and existing.is_active:
        raise HTTPException(
            status_code=409,
            detail="This educator is already assigned to this learner.",
        )

    if existing:
        existing.is_active = True
        existing.assigned_by_id = current_user.id
        assignment = existing
    else:
        assignment = EducatorLearnerAssignment(
            educator_id=educator.id,
            learner_id=learner.id,
            assigned_by_id=current_user.id,
            is_active=True,
        )
        db.add(assignment)

    db.commit()
    db.refresh(assignment)

    return {
        "message": "Educator assigned successfully.",
        "assignment_id": assignment.id,
        "educator_id": educator.id,
        "learner_id": learner.id,
        "is_active": assignment.is_active,
    }


@router.get("/my-learners")
def get_assigned_learners(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Educator views only learners assigned to their account."""

    require_role(current_user, "educator")

    records = (
        db.query(User, LearnerProfile)
        .join(
            EducatorLearnerAssignment,
            EducatorLearnerAssignment.learner_id == User.id,
        )
        .outerjoin(
            LearnerProfile,
            LearnerProfile.user_id == User.id,
        )
        .filter(
            EducatorLearnerAssignment.educator_id == current_user.id,
            EducatorLearnerAssignment.is_active.is_(True),
        )
        .all()
    )

    return [
        {
            "learner_id": learner.id,
            "full_name": learner.full_name,
            "preferred_name": profile.preferred_name if profile else None,
            "learning_preferences": (
                profile.learning_preferences if profile else None
            ),
        }
        for learner, profile in records
    ]


@router.delete("/{assignment_id}")
def revoke_educator_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin revokes an educator's assignment."""

    require_role(current_user, "admin")

    assignment = (
        db.query(EducatorLearnerAssignment)
        .filter(
            EducatorLearnerAssignment.id == assignment_id,
            EducatorLearnerAssignment.is_active.is_(True),
        )
        .first()
    )

    if not assignment:
        raise HTTPException(
            status_code=404,
            detail="Active educator assignment not found.",
        )

    assignment.is_active = False

    db.commit()

    return {
        "message": "Educator assignment revoked successfully.",
        "assignment_id": assignment.id,
        "is_active": False,
    }