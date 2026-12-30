from datetime import datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class LearningPathwayStep(Base):
    __tablename__ = "learning_pathway_steps"

    __table_args__ = (
        UniqueConstraint(
            "pathway_id",
            "activity_type",
            "activity_key",
            name="uq_pathway_activity",
        ),
        CheckConstraint(
            "activity_type IN "
            "('lesson', 'social_scenario', "
            "'expression_activity', 'ar_activity')",
            name="ck_pathway_step_activity_type",
        ),
        CheckConstraint(
            "status IN "
            "('proposed', 'accepted', 'skipped', "
            "'in_progress', 'completed', 'stopped')",
            name="ck_pathway_step_status",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    pathway_id: Mapped[int] = mapped_column(
        ForeignKey("learning_pathways.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    sequence_order: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    activity_type: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
    )

    activity_key: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    rationale: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    relevance_score: Mapped[float] = mapped_column(
        Float,
        default=0.0,
        nullable=False,
    )

    preference_match_score: Mapped[float] = mapped_column(
        Float,
        default=0.0,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="proposed",
        nullable=False,
    )

    constraints_snapshot: Mapped[dict[str, Any] | None] = (
        mapped_column(JSON, nullable=True)
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )