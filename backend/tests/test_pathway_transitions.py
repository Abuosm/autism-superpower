import pytest
from sqlalchemy import func, select

from app.models import (
    LearningPathway,
    LearningPathwayStep,
    PathwayActivityEvent,
)
from app.services.pathway_engine import generate_pathway
from app.services.pathway_transitions import (
    PathwayTransitionError,
    apply_pathway_action,
)


def create_pathway(db, pathway_data):
    pathway, _, _ = generate_pathway(
        db,
        pathway_data["goal"],
    )

    steps = db.scalars(
        select(LearningPathwayStep)
        .where(LearningPathwayStep.pathway_id == pathway.id)
        .order_by(LearningPathwayStep.sequence_order)
    ).all()

    return pathway, steps


def accept_pathway(db, pathway):
    return apply_pathway_action(
        db=db,
        pathway=pathway,
        action="accept",
        idempotency_key="accept-test",
    )


def count_events(db, pathway_id, event_type=None):
    query = (
        select(func.count())
        .select_from(PathwayActivityEvent)
        .where(PathwayActivityEvent.pathway_id == pathway_id)
    )

    if event_type:
        query = query.where(PathwayActivityEvent.event_type == event_type)

    return db.scalar(query)


def test_accept_start_complete_and_repeat(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)
    step = steps[0]

    accept_pathway(db, pathway)

    assert pathway.status == "active"
    assert step.status == "accepted"

    apply_pathway_action(
        db,
        pathway,
        "start",
        step_id=step.id,
        idempotency_key="start-test",
    )

    assert step.status == "in_progress"

    apply_pathway_action(
        db,
        pathway,
        "complete",
        step_id=step.id,
        idempotency_key="complete-test",
    )

    assert step.status == "completed"

    apply_pathway_action(
        db,
        pathway,
        "repeat",
        step_id=step.id,
        idempotency_key="repeat-test",
    )

    assert step.status == "accepted"
    assert pathway.status == "active"

    assert count_events(db, pathway.id, "accepted") == 1
    assert count_events(db, pathway.id, "started") == 1
    assert count_events(db, pathway.id, "completed") == 1
    assert count_events(db, pathway.id, "repeated") == 1


def test_skip_can_complete_pathway_and_repeat_reopens_it(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    for index, step in enumerate(steps):
        apply_pathway_action(
            db,
            pathway,
            "skip",
            step_id=step.id,
            idempotency_key=f"skip-test-{index}",
        )

    assert pathway.status == "completed"
    assert all(step.status == "skipped" for step in steps)

    apply_pathway_action(
        db,
        pathway,
        "repeat",
        step_id=steps[0].id,
        idempotency_key="repeat-completed-pathway",
    )

    assert pathway.status == "active"
    assert steps[0].status == "accepted"


def test_reorder_changes_sequence(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    original_first = steps[0]
    original_second = steps[1]

    apply_pathway_action(
        db,
        pathway,
        "reorder",
        step_id=original_first.id,
        target_sequence_order=2,
        idempotency_key="reorder-test",
    )

    db.flush()

    assert original_second.sequence_order == 1
    assert original_first.sequence_order == 2

    event = db.scalar(
        select(PathwayActivityEvent).where(
            PathwayActivityEvent.idempotency_key == "reorder-test"
        )
    )

    assert event is not None
    assert event.event_type == "reordered"
    assert event.actor_type == "learner"


def test_stop_pathway(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    apply_pathway_action(
        db,
        pathway,
        "stop",
        idempotency_key="stop-test",
    )

    assert pathway.status == "stopped"
    assert all(step.status == "stopped" for step in steps)

    assert count_events(db, pathway.id, "stopped") == 1


def test_idempotency_prevents_duplicate_events(
    db,
    pathway_data,
):
    pathway, _ = create_pathway(db, pathway_data)

    first_event, replayed_first = apply_pathway_action(
        db,
        pathway,
        "accept",
        idempotency_key="same-accept-key",
    )

    second_event, replayed_second = apply_pathway_action(
        db,
        pathway,
        "accept",
        idempotency_key="same-accept-key",
    )

    assert replayed_first is False
    assert replayed_second is True

    assert first_event.id == second_event.id
    assert count_events(db, pathway.id, "accepted") == 1


def test_idempotency_key_cannot_be_reused_for_another_action(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    with pytest.raises(PathwayTransitionError):
        apply_pathway_action(
            db,
            pathway,
            "start",
            step_id=steps[0].id,
            idempotency_key="accept-test",
        )


def test_activity_cannot_be_completed_before_start(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    with pytest.raises(PathwayTransitionError):
        apply_pathway_action(
            db,
            pathway,
            "complete",
            step_id=steps[0].id,
            idempotency_key="invalid-complete-test",
        )

    assert steps[0].status == "accepted"


def test_proposed_pathway_does_not_start_automatically(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    assert pathway.status == "proposed"

    with pytest.raises(PathwayTransitionError):
        apply_pathway_action(
            db,
            pathway,
            "start",
            step_id=steps[0].id,
            idempotency_key="premature-start-test",
        )

    assert steps[0].status == "proposed"


def test_reorder_idempotency_rejects_different_target(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    step = steps[0]

    apply_pathway_action(
        db,
        pathway,
        "reorder",
        step_id=step.id,
        target_sequence_order=2,
        idempotency_key="reorder-idempotency-check",
    )

    with pytest.raises(PathwayTransitionError):
        apply_pathway_action(
            db,
            pathway,
            "reorder",
            step_id=step.id,
            target_sequence_order=1,
            idempotency_key="reorder-idempotency-check",
        )


def test_reorder_idempotency_accepts_same_request(
    db,
    pathway_data,
):
    pathway, steps = create_pathway(db, pathway_data)

    accept_pathway(db, pathway)

    step = steps[0]

    first_event, first_replay = apply_pathway_action(
        db,
        pathway,
        "reorder",
        step_id=step.id,
        target_sequence_order=2,
        idempotency_key="same-reorder-request",
    )

    second_event, second_replay = apply_pathway_action(
        db,
        pathway,
        "reorder",
        step_id=step.id,
        target_sequence_order=2,
        idempotency_key="same-reorder-request",
    )

    assert first_replay is False
    assert second_replay is True
    assert first_event.id == second_event.id