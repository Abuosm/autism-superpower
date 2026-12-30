
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.activity_registry import ACTIVITY_REGISTRIES
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import (
    GoalActivityMapping,
    LearningGoal,
    LearningPathway,
    LearningPathwayStep,
    LearningLesson,
    LearningCategory,
    LearnerProfile,
    User,
)
from app.schemas.pathway import (
    GoalActivityMappingCreate,
    GoalActivityMappingResponse,
    LearningGoalCreate,
    LearningGoalResponse,
    LearningPathwayResponse,
    PathwayActionRequest,
    PathwayActionResponse,
    PathwayGenerationResponse,
)
from app.services.pathway_engine import (
    PathwayValidationError,
    generate_pathway,
)
from app.services.pathway_transitions import (
    PathwayTransitionError,
    apply_pathway_action,
)


router = APIRouter(
    prefix="/pathways",
    tags=["Learner-Governed Pathways"],
)

PREFERENCE_ROOTS = {
    "communication_preferences",
    "sensory_preferences",
    "learning_preferences",
}


def require_learner(current_user: User) -> None:
    role = getattr(current_user.role, "value", current_user.role)

    if role != "learner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only learner accounts can access this resource.",
        )


def get_owned_goal_or_404(
    db: Session,
    goal_id: int,
    learner_id: int,
) -> LearningGoal:
    goal = db.scalar(
        select(LearningGoal).where(
            LearningGoal.id == goal_id,
            LearningGoal.learner_id == learner_id,
            LearningGoal.is_active.is_(True),
        )
    )

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning goal not found.",
        )

    return goal


def get_owned_pathway_or_404(
    db: Session,
    pathway_id: int,
    learner_id: int,
    lock: bool = False,
) -> LearningPathway:
    statement = select(LearningPathway).where(
        LearningPathway.id == pathway_id,
        LearningPathway.learner_id == learner_id,
    )

    if lock:
        statement = statement.with_for_update()

    pathway = db.scalar(statement)

    if pathway is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning pathway not found.",
        )

    return pathway


def validate_activity_mapping(
    db: Session,
    activity_type: str,
    activity_key: str,
) -> None:
    """Validate that a mapped activity exists in its source module."""

    if activity_type == "lesson":
        lesson = db.scalar(
            select(LearningLesson)
            .join(
                LearningCategory,
                LearningLesson.category_id == LearningCategory.id,
            )
            .where(
                LearningLesson.slug == activity_key,
                LearningLesson.is_published.is_(True),
                LearningCategory.is_active.is_(True),
            )
        )

        if lesson is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=(
                    "Published lesson with an active category "
                    "not found."
                ),
            )

        return

    registry = ACTIVITY_REGISTRIES.get(activity_type)

    if registry is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Unsupported activity type.",
        )

    if activity_key not in registry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                f"Activity '{activity_key}' is not registered "
                f"for '{activity_type}'."
            ),
        )


def validate_preference_requirements(
    requirements: dict | None,
) -> None:
    """Validate the structure and roots of preference requirements."""

    if requirements is None:
        return

    if not isinstance(requirements, dict):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Preference requirements must be an object.",
        )

    unknown_sections = set(requirements) - {"hard", "soft"}

    if unknown_sections:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Preference requirements may only contain "
                "'hard' and 'soft'."
            ),
        )

    for section in ("hard", "soft"):
        section_data = requirements.get(section, {})

        if not isinstance(section_data, dict):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Preference requirements '{section}' "
                    "must be an object."
                ),
            )

        for path in section_data:
            if not isinstance(path, str) or not path.strip():
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        "Preference requirement paths "
                        "must be non-empty strings."
                    ),
                )

            parts = path.split(".")

            if (
                any(not part.strip() for part in parts)
                or parts[0] not in PREFERENCE_ROOTS
            ):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Invalid learner preference path: '{path}'. "
                        "Use communication_preferences, "
                        "sensory_preferences, or "
                        "learning_preferences."
                    ),
                )


def serialize_pathway(
    db: Session,
    pathway: LearningPathway,
) -> LearningPathwayResponse:
    steps = db.scalars(
        select(LearningPathwayStep)
        .where(
            LearningPathwayStep.pathway_id == pathway.id
        )
        .order_by(LearningPathwayStep.sequence_order)
    ).all()

    return LearningPathwayResponse.model_validate(
        {
            "id": pathway.id,
            "learner_id": pathway.learner_id,
            "goal_id": pathway.goal_id,
            "status": pathway.status,
            "algorithm_version": pathway.algorithm_version,
            "preference_snapshot": pathway.preference_snapshot,
            "steps": steps,
        }
    )


@router.post(
    "/goals",
    response_model=LearningGoalResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_learning_goal(
    data: LearningGoalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_learner(current_user)

    goal = LearningGoal(
        learner_id=current_user.id,
        title=data.title,
        description=data.description,
        is_active=True,
    )

    db.add(goal)

    try:
        db.commit()
        db.refresh(goal)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "An active or existing goal with this title "
                "already exists."
            ),
        )
    except Exception:
        db.rollback()
        raise

    return goal


@router.post(
    "/goals/{goal_id}/activities",
    response_model=GoalActivityMappingResponse,
    status_code=status.HTTP_201_CREATED,
)
def map_activity_to_goal(
    goal_id: int,
    data: GoalActivityMappingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_learner(current_user)

    goal = get_owned_goal_or_404(
        db,
        goal_id,
        current_user.id,
    )

    validate_activity_mapping(
        db,
        data.activity_type,
        data.activity_key,
    )

    validate_preference_requirements(
        data.preference_requirements,
    )

    mapping = GoalActivityMapping(
        goal_id=goal.id,
        activity_type=data.activity_type,
        activity_key=data.activity_key,
        relevance_weight=data.relevance_weight,
        preference_requirements=(
            data.preference_requirements or None
        ),
        is_active=True,
    )

    db.add(mapping)

    try:
        db.commit()
        db.refresh(mapping)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This activity is already mapped to the goal.",
        )
    except Exception:
        db.rollback()
        raise

    return mapping


@router.post(
    "/goals/{goal_id}/generate",
    response_model=PathwayGenerationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_suggested_pathway(
    goal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_learner(current_user)

    goal = get_owned_goal_or_404(
        db,
        goal_id,
        current_user.id,
    )

    try:
        pathway, eligible_count, excluded_count = generate_pathway(
            db,
            goal,
        )

        db.commit()
        db.refresh(pathway)

    except PathwayValidationError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )
    except Exception:
        db.rollback()
        raise

    return {
        "pathway": serialize_pathway(db, pathway),
        "eligible_activity_count": eligible_count,
        "excluded_activity_count": excluded_count,
    }


@router.post(
    "/{pathway_id}/actions",
    response_model=PathwayActionResponse,
)
def perform_pathway_action(
    pathway_id: int,
    data: PathwayActionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_learner(current_user)

    pathway = get_owned_pathway_or_404(
        db,
        pathway_id,
        current_user.id,
        lock=True,
    )

    try:
        event, replayed = apply_pathway_action(
            db=db,
            pathway=pathway,
            action=data.action,
            step_id=data.step_id,
            target_sequence_order=data.target_sequence_order,
            idempotency_key=data.idempotency_key,
        )

        db.commit()
        db.refresh(pathway)
        db.refresh(event)

    except PathwayTransitionError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        )
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This action conflicts with an existing event. "
                "Check the idempotency key and retry if appropriate."
            ),
        )
    except Exception:
        db.rollback()
        raise

    return {
        "pathway": serialize_pathway(db, pathway),
        "event_id": event.id,
        "replayed": replayed,
    }


@router.get(
    "/{pathway_id}",
    response_model=LearningPathwayResponse,
)
def get_learning_pathway(
    pathway_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    require_learner(current_user)

    pathway = get_owned_pathway_or_404(
        db,
        pathway_id,
        current_user.id,
    )

    return serialize_pathway(db, pathway)
