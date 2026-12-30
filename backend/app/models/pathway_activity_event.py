from datetime import datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    JSON,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PathwayActivityEvent(Base):
    __tablename__ = "pathway_activity_events"

    __table_args__ = (
        CheckConstraint(
            "event_type IN "
            "('recommended', 'accepted', 'skipped', "
            "'repeated', 'reordered', 'started', "
            "'completed', 'stopped')",
            name="ck_pathway_event_type",
        ),
        CheckConstraint(
            "actor_type IN ('system', 'learner')",
            name="ck_pathway_event_actor",
        ),
        UniqueConstraint(
            "idempotency_key",
            name="uq_pathway_event_idempotency",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    learner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    pathway_id: Mapped[int] = mapped_column(
        ForeignKey("learning_pathways.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    step_id: Mapped[int | None] = mapped_column(
        ForeignKey(
            "learning_pathway_steps.id",
            ondelete="SET NULL",
        ),
        nullable=True,
        index=True,
    )

    event_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    actor_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    idempotency_key: Mapped[str | None] = mapped_column(
        String(120),
        nullable=True,
    )

    event_data: Mapped[dict[str, Any] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )