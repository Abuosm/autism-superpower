from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.activity_registry import ACTIVITY_REGISTRIES
from app.models import (
    GoalActivityMapping,
    LearningGoal,
    LearningPathway,
    LearningPathwayStep,
    PathwayActivityEvent,
    LearningLesson,
    LearningCategory,
    LearnerProfile,
)


ALGORITHM_VERSION = "PCLG-POF-1.0"

RELEVANCE_WEIGHT = 0.60
PREFERENCE_WEIGHT = 0.40

PREFERENCE_ROOTS = {
    "communication_preferences",
    "sensory_preferences",
    "learning_preferences",
}

_MISSING = object()


class PathwayValidationError(Exception):
    pass


def _read_preference(
    preferences: dict[str, Any],
    dotted_path: str,
) -> Any:
    """Read a learner preference using a validated dotted path."""

    if not isinstance(dotted_path, str) or not dotted_path.strip():
        raise PathwayValidationError(
            "Preference paths must be non-empty strings."
        )

    parts = dotted_path.split(".")

    if any(not part.strip() for part in parts):
        raise PathwayValidationError(
            f"Invalid preference path: '{dotted_path}'."
        )

    if parts[0] not in PREFERENCE_ROOTS:
        raise PathwayValidationError(
            f"Unknown learner preference category: '{parts[0]}'."
        )

    current: Any = preferences

    for part in parts:
        if not isinstance(current, dict) or part not in current:
            return _MISSING

        current = current[part]

    return current


def _evaluate_preferences(
    preferences: dict[str, Any],
    requirements: dict[str, Any] | None,
) -> tuple[bool, float]:
    """
    Evaluate hard and soft learner preference requirements.

    Hard requirements determine eligibility.
    Soft requirements contribute to ranking.
    """

    if requirements is None or requirements == {}:
        return True, 1.0

    if not isinstance(requirements, dict):
        raise PathwayValidationError(
            "Preference requirements must be an object."
        )

    unknown_sections = set(requirements) - {"hard", "soft"}

    if unknown_sections:
        raise PathwayValidationError(
            "Preference requirements may contain only 'hard' and 'soft'."
        )

    hard_requirements = requirements.get("hard", {})
    soft_requirements = requirements.get("soft", {})

    if not isinstance(hard_requirements, dict):
        raise PathwayValidationError(
            "Preference requirements 'hard' must be an object."
        )

    if not isinstance(soft_requirements, dict):
        raise PathwayValidationError(
            "Preference requirements 'soft' must be an object."
        )

    for path, expected in hard_requirements.items():
        actual = _read_preference(preferences, path)

        if actual is _MISSING or actual != expected:
            return False, 0.0

    if not soft_requirements:
        return True, 1.0

    matches = 0

    for path, expected in soft_requirements.items():
        actual = _read_preference(preferences, path)

        if actual is not _MISSING and actual == expected:
            matches += 1

    return True, matches / len(soft_requirements)


def _get_learner_preferences(
    db: Session,
    learner_id: int,
) -> dict[str, Any]:
    profile = db.scalar(
        select(LearnerProfile).where(
            LearnerProfile.user_id == learner_id
        )
    )

    if profile is None:
        raise PathwayValidationError(
            "Learner profile not found. Create a learner profile first."
        )

    return {
        "communication_preferences": (
            profile.communication_preferences or {}
        ),
        "sensory_preferences": (
            profile.sensory_preferences or {}
        ),
        "learning_preferences": (
            profile.learning_preferences or {}
        ),
    }


def _resolve_activity_title(
    db: Session,
    mapping: GoalActivityMapping,
) -> str:
    """Validate and resolve an activity against its authoritative registry."""

    activity_type = mapping.activity_type
    activity_key = mapping.activity_key

    if activity_type == "lesson":
        lesson = db.scalar(
            select(LearningLesson)
            .join(LearningLesson.category)
            .where(
                LearningLesson.slug == activity_key,
                LearningLesson.is_published.is_(True),
                LearningCategory.is_active.is_(True),
            )
        )

        if lesson is None:
            raise PathwayValidationError(
                f"Published lesson '{activity_key}' with an active "
                "category was not found."
            )

        return lesson.title

    registry = ACTIVITY_REGISTRIES.get(activity_type)

    if registry is None:
        raise PathwayValidationError(
            f"Unsupported activity type: '{activity_type}'."
        )

    if activity_key not in registry:
        raise PathwayValidationError(
            f"Activity '{activity_key}' is not registered for "
            f"activity type '{activity_type}'."
        )

    return (
        activity_key
        .replace("-", " ")
        .replace("_", " ")
        .title()
    )


def generate_pathway(
    db: Session,
    goal: LearningGoal,
) -> tuple[LearningPathway, int, int]:
    """
    Build a deterministic, preference-constrained pathway.

    AI does not select, rank, accept, or start activities.
    Learner approval is required before pathway progression.
    """

    preferences = _get_learner_preferences(
        db,
        goal.learner_id,
    )

    mappings = db.scalars(
        select(GoalActivityMapping)
        .where(
            GoalActivityMapping.goal_id == goal.id,
            GoalActivityMapping.is_active.is_(True),
        )
        .order_by(
            GoalActivityMapping.activity_type,
            GoalActivityMapping.activity_key,
        )
    ).all()

    if not mappings:
        raise PathwayValidationError(
            "No active activities are mapped to this learning goal."
        )

    eligible_candidates: list[dict[str, Any]] = []
    excluded_count = 0

    for mapping in mappings:
        eligible, preference_score = _evaluate_preferences(
            preferences,
            mapping.preference_requirements,
        )

        if not eligible:
            excluded_count += 1
            continue

        title = _resolve_activity_title(db, mapping)

        relevance_score = float(mapping.relevance_weight)

        combined_score = (
            RELEVANCE_WEIGHT * relevance_score
            + PREFERENCE_WEIGHT * preference_score
        )

        eligible_candidates.append(
            {
                "mapping": mapping,
                "title": title,
                "relevance_score": relevance_score,
                "preference_score": preference_score,
                "combined_score": combined_score,
            }
        )

    eligible_candidates.sort(
        key=lambda candidate: (
            -candidate["combined_score"],
            candidate["mapping"].activity_type,
            candidate["mapping"].activity_key,
        )
    )

    pathway = LearningPathway(
        learner_id=goal.learner_id,
        goal_id=goal.id,
        status="proposed",
        algorithm_version=ALGORITHM_VERSION,
        preference_snapshot=preferences,
    )

    db.add(pathway)
    db.flush()

    for sequence, candidate in enumerate(
        eligible_candidates,
        start=1,
    ):
        mapping = candidate["mapping"]

        step = LearningPathwayStep(
            pathway_id=pathway.id,
            sequence_order=sequence,
            activity_type=mapping.activity_type,
            activity_key=mapping.activity_key,
            title=candidate["title"],
            rationale=(
                "Ranked using goal relevance and explicit learner "
                "preference matching. Learner approval is required."
            ),
            relevance_score=candidate["relevance_score"],
            preference_match_score=candidate["preference_score"],
            status="proposed",
            constraints_snapshot=(
                mapping.preference_requirements or {}
            ),
        )

        db.add(step)
        db.flush()

        db.add(
            PathwayActivityEvent(
                learner_id=goal.learner_id,
                pathway_id=pathway.id,
                step_id=step.id,
                event_type="recommended",
                actor_type="system",
                event_data={
                    "algorithm_version": ALGORITHM_VERSION,
                    "sequence_order": sequence,
                    "relevance_score": candidate["relevance_score"],
                    "preference_match_score": candidate[
                        "preference_score"
                    ],
                    "combined_score": candidate["combined_score"],
                },
            )
        )

    db.flush()
    db.refresh(pathway)

    return (
        pathway,
        len(eligible_candidates),
        excluded_count,
    )