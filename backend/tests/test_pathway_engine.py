import pytest
from sqlalchemy import select

from app.models import (
    LearningPathwayStep,
    PathwayActivityEvent,
)
from app.services.pathway_engine import (
    PathwayValidationError,
    _evaluate_preferences,
    generate_pathway,
)


def test_hard_constraints_exclude_incompatible_activities(
    db,
    pathway_data,
):
    goal = pathway_data["goal"]

    pathway, eligible_count, excluded_count = generate_pathway(
        db,
        goal,
    )

    steps = db.scalars(
        select(LearningPathwayStep)
        .where(LearningPathwayStep.pathway_id == pathway.id)
    ).all()

    assert eligible_count == 2
    assert excluded_count == 1
    assert len(steps) == 2

    activity_keys = {step.activity_key for step in steps}

    assert "cafe-order" in activity_keys
    assert "expression-basics-v1" in activity_keys
    assert "cafe-object" not in activity_keys


def test_soft_preferences_affect_ranking(
    db,
    pathway_data,
):
    pathway, _, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    steps = db.scalars(
        select(LearningPathwayStep)
        .where(LearningPathwayStep.pathway_id == pathway.id)
        .order_by(LearningPathwayStep.sequence_order)
    ).all()

    assert steps[0].activity_key == "cafe-order"
    assert steps[0].preference_match_score == 1.0

    assert steps[1].activity_key == "expression-basics-v1"
    assert steps[1].preference_match_score == 0.0


def test_recommendations_are_created_as_proposed(
    db,
    pathway_data,
):
    pathway, _, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    steps = db.scalars(
        select(LearningPathwayStep)
        .where(LearningPathwayStep.pathway_id == pathway.id)
    ).all()

    assert pathway.status == "proposed"
    assert len(steps) == 2
    assert all(step.status == "proposed" for step in steps)


def test_recommendations_record_system_provenance(
    db,
    pathway_data,
):
    pathway, eligible_count, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    events = db.scalars(
        select(PathwayActivityEvent)
        .where(PathwayActivityEvent.pathway_id == pathway.id)
    ).all()

    assert len(events) == eligible_count
    assert all(event.event_type == "recommended" for event in events)
    assert all(event.actor_type == "system" for event in events)

    assert all(
        event.event_data["algorithm_version"] == "PCLG-POF-1.0"
        for event in events
    )


def test_pathway_generation_is_deterministic(
    db,
    pathway_data,
):
    first_pathway, _, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    second_pathway, _, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    def get_order(pathway_id):
        steps = db.scalars(
            select(LearningPathwayStep)
            .where(
                LearningPathwayStep.pathway_id == pathway_id
            )
            .order_by(LearningPathwayStep.sequence_order)
        ).all()

        return [
            (
                step.activity_type,
                step.activity_key,
                step.sequence_order,
            )
            for step in steps
        ]

    assert get_order(first_pathway.id) == get_order(second_pathway.id)


def test_unknown_preference_root_is_rejected():
    preferences = {
        "sensory_preferences": {"motion": "reduced"},
        "communication_preferences": {},
        "learning_preferences": {},
    }

    with pytest.raises(PathwayValidationError):
        _evaluate_preferences(
            preferences,
            {
                "hard": {
                    "unknown_preferences.setting": None
                }
            },
        )


def test_missing_preference_does_not_match_none():
    preferences = {
        "sensory_preferences": {},
        "communication_preferences": {},
        "learning_preferences": {},
    }

    eligible, score = _evaluate_preferences(
        preferences,
        {
            "hard": {
                "sensory_preferences.motion": None
            }
        },
    )

    assert eligible is False
    assert score == 0.0


def test_invalid_social_activity_is_rejected(
    db,
    pathway_data,
):
    mapping = pathway_data["mappings"][0]
    mapping.activity_key = "not-a-real-scenario"

    with pytest.raises(PathwayValidationError):
        generate_pathway(db, pathway_data["goal"])


def test_invalid_expression_activity_is_rejected(
    db,
    pathway_data,
):
    mapping = pathway_data["mappings"][2]
    mapping.activity_key = "not-a-real-expression-activity"

    with pytest.raises(PathwayValidationError):
        generate_pathway(db, pathway_data["goal"])


def test_invalid_ar_activity_is_rejected_when_eligible(
    db,
    pathway_data,
):
    mapping = pathway_data["mappings"][1]

    mapping.activity_key = "cafe-object"
    mapping.preference_requirements = None

    with pytest.raises(PathwayValidationError):
        generate_pathway(db, pathway_data["goal"])