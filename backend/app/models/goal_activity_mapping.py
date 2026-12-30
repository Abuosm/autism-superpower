from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    JSON,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class GoalActivityMapping(Base):
    __tablename__ = "goal_activity_mappings"

    __table_args__ = (
        UniqueConstraint(
            "goal_id",
            "activity_type",
            "activity_key",
            name="uq_goal_activity_mapping",
        ),
        CheckConstraint(
            "activity_type IN "
            "('lesson', 'social_scenario', "
            "'expression_activity', 'ar_activity')",
            name="ck_goal_activity_type",
        ),
        CheckConstraint(
            "relevance_weight >= 0 AND relevance_weight <= 1",
            name="ck_goal_activity_relevance",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    goal_id: Mapped[int] = mapped_column(
        ForeignKey("learning_goals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    activity_type: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
    )

    activity_key: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
    )

    relevance_weight: Mapped[float] = mapped_column(
        Float,
        default=1.0,
        nullable=False,
    )

    preference_requirements: Mapped[dict[str, Any] | None] = (
        mapped_column(JSON, nullable=True)
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )