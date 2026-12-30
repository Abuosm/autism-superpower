from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    LearningPathway,
    LearningPathwayStep,
    PathwayActivityEvent,
)


class PathwayTransitionError(Exception):
    pass


EVENT_TYPE_MAP = {
    "accept": "accepted",
    "start": "started",
    "skip": "skipped",
    "repeat": "repeated",
    "reorder": "reordered",
    "complete": "completed",
    "stop": "stopped",
}


def _record_event(
    db: Session,
    pathway: LearningPathway,
    step: LearningPathwayStep | None,
    event_type: str,
    idempotency_key: str | None,
    event_data: dict | None = None,
) -> PathwayActivityEvent:
    event = PathwayActivityEvent(
        learner_id=pathway.learner_id,
        pathway_id=pathway.id,
        step_id=step.id if step else None,
        event_type=event_type,
        actor_type="learner",
        idempotency_key=idempotency_key,
        event_data=event_data or {},
    )

    db.add(event)
    db.flush()

    return event


def _get_steps(
    db: Session,
    pathway_id: int,
) -> list[LearningPathwayStep]:
    return db.scalars(
        select(LearningPathwayStep)
        .where(
            LearningPathwayStep.pathway_id == pathway_id
        )
        .order_by(
            LearningPathwayStep.sequence_order
        )
        .with_for_update()
    ).all()


def _update_completion_status(
    pathway: LearningPathway,
    steps: list[LearningPathwayStep],
) -> None:
    terminal_statuses = {"completed", "skipped"}

    if steps and all(
        step.status in terminal_statuses
        for step in steps
    ):
        pathway.status = "completed"


def _validate_idempotency_replay(
    existing_event: PathwayActivityEvent,
    pathway: LearningPathway,
    expected_event_type: str,
    step_id: int | None,
    target_sequence_order: int | None,
) -> None:
    if (
        existing_event.pathway_id != pathway.id
        or existing_event.learner_id != pathway.learner_id
        or existing_event.event_type != expected_event_type
        or existing_event.step_id != step_id
    ):
        raise PathwayTransitionError(
            "This idempotency key was already used "
            "for a different action."
        )

    if expected_event_type == "reordered":
        event_data = existing_event.event_data or {}

        if (
            event_data.get("new_sequence_order")
            != target_sequence_order
        ):
            raise PathwayTransitionError(
                "This idempotency key was already used "
                "for a reorder with a different target position."
            )


def apply_pathway_action(
    db: Session,
    pathway: LearningPathway,
    action: str,
    step_id: int | None = None,
    target_sequence_order: int | None = None,
    idempotency_key: str | None = None,
) -> tuple[PathwayActivityEvent, bool]:

    if action not in EVENT_TYPE_MAP:
        raise PathwayTransitionError(
            "Unsupported pathway action."
        )

    expected_event_type = EVENT_TYPE_MAP[action]

    if action == "reorder":
        if target_sequence_order is None:
            raise PathwayTransitionError(
                "Reordering requires target_sequence_order."
            )
    elif target_sequence_order is not None:
        raise PathwayTransitionError(
            "target_sequence_order is only valid for reorder."
        )

    if action in {"accept", "stop"}:
        if step_id is not None:
            raise PathwayTransitionError(
                f"The '{action}' action applies to the entire pathway "
                "and must not include a step ID."
            )
    elif step_id is None:
        raise PathwayTransitionError(
            f"The '{action}' action requires a step ID."
        )

    # Idempotency check: the same key must represent the same request.
    if idempotency_key:
        existing_event = db.scalar(
            select(PathwayActivityEvent).where(
                PathwayActivityEvent.idempotency_key
                == idempotency_key
            )
        )

        if existing_event is not None:
            _validate_idempotency_replay(
                existing_event=existing_event,
                pathway=pathway,
                expected_event_type=expected_event_type,
                step_id=step_id,
                target_sequence_order=target_sequence_order,
            )

            return existing_event, True

    steps = _get_steps(db, pathway.id)

    if action in {"accept", "stop"}:
        step = None
    else:
        step = next(
            (item for item in steps if item.id == step_id),
            None,
        )

        if step is None:
            raise PathwayTransitionError(
                "The requested step does not belong to this pathway."
            )

    if action == "reorder":
        if not 1 <= target_sequence_order <= len(steps):
            raise PathwayTransitionError(
                "The requested sequence position is outside the pathway."
            )

    # Accept pathway.
    if action == "accept":
        if pathway.status != "proposed":
            raise PathwayTransitionError(
                "Only a proposed pathway can be accepted."
            )

        if not steps:
            raise PathwayTransitionError(
                "This pathway has no activities to accept."
            )

        pathway.status = "active"

        for item in steps:
            if item.status == "proposed":
                item.status = "accepted"

        return (
            _record_event(
                db,
                pathway,
                None,
                "accepted",
                idempotency_key,
                {
                    "decision": "learner_accepted_pathway",
                    "step_count": len(steps),
                },
            ),
            False,
        )

    # Stop pathway.
    if action == "stop":
        if pathway.status not in {"proposed", "active"}:
            raise PathwayTransitionError(
                "Only a proposed or active pathway can be stopped."
            )

        pathway.status = "stopped"

        for item in steps:
            if item.status not in {
                "completed",
                "skipped",
                "stopped",
            }:
                item.status = "stopped"

        return (
            _record_event(
                db,
                pathway,
                None,
                "stopped",
                idempotency_key,
                {
                    "decision": "learner_stopped_pathway",
                },
            ),
            False,
        )

    # Other actions require an active pathway.
    if pathway.status != "active":
        if not (
            action == "repeat"
            and pathway.status == "completed"
        ):
            raise PathwayTransitionError(
                "Accept the pathway before changing its activities."
            )

    assert step is not None

    # Start activity.
    if action == "start":
        if step.status != "accepted":
            raise PathwayTransitionError(
                "Only an accepted activity can be started."
            )

        step.status = "in_progress"

        return (
            _record_event(
                db,
                pathway,
                step,
                "started",
                idempotency_key,
                {
                    "activity_type": step.activity_type,
                    "activity_key": step.activity_key,
                },
            ),
            False,
        )

    # Skip activity.
    if action == "skip":
        if step.status not in {
            "proposed",
            "accepted",
            "in_progress",
        }:
            raise PathwayTransitionError(
                "This activity cannot be skipped in its current state."
            )

        previous_status = step.status
        step.status = "skipped"

        _update_completion_status(pathway, steps)

        return (
            _record_event(
                db,
                pathway,
                step,
                "skipped",
                idempotency_key,
                {
                    "previous_status": previous_status,
                },
            ),
            False,
        )

    # Repeat activity.
    if action == "repeat":
        if step.status not in {"completed", "skipped"}:
            raise PathwayTransitionError(
                "Only a completed or skipped activity can be repeated."
            )

        previous_status = step.status
        step.status = "accepted"
        pathway.status = "active"

        return (
            _record_event(
                db,
                pathway,
                step,
                "repeated",
                idempotency_key,
                {
                    "previous_status": previous_status,
                    "decision": "learner_requested_repeat",
                },
            ),
            False,
        )

    # Reorder activity.
    if action == "reorder":
        if step.status not in {"proposed", "accepted"}:
            raise PathwayTransitionError(
                "Only proposed or accepted activities can be reordered."
            )

        old_order = step.sequence_order

        if old_order != target_sequence_order:
            reordered = list(steps)
            reordered.remove(step)
            reordered.insert(
                target_sequence_order - 1,
                step,
            )

            for position, item in enumerate(
                reordered,
                start=1,
            ):
                item.sequence_order = position

        return (
            _record_event(
                db,
                pathway,
                step,
                "reordered",
                idempotency_key,
                {
                    "previous_sequence_order": old_order,
                    "new_sequence_order": target_sequence_order,
                },
            ),
            False,
        )

    # Complete activity.
    if action == "complete":
        if step.status != "in_progress":
            raise PathwayTransitionError(
                "An activity must be started before it can be completed."
            )

        step.status = "completed"

        _update_completion_status(pathway, steps)

        return (
            _record_event(
                db,
                pathway,
                step,
                "completed",
                idempotency_key,
                {
                    "activity_type": step.activity_type,
                    "activity_key": step.activity_key,
                },
            ),
            False,
        )

    raise PathwayTransitionError(
        "The requested transition is not supported."
    )