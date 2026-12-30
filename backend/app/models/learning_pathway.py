from datetime import datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    JSON,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class LearningPathway(Base):
    __tablename__ = "learning_pathways"

    __table_args__ = (
        CheckConstraint(
            "status IN "
            "('proposed', 'active', 'completed', 'stopped')",
            name="ck_learning_pathway_status",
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

    goal_id: Mapped[int] = mapped_column(
        ForeignKey("learning_goals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="proposed",
        nullable=False,
    )

    algorithm_version: Mapped[str] = mapped_column(
        String(40),
        default="PCLG-POF-1.0",
        nullable=False,
    )

    preference_snapshot: Mapped[dict[str, Any] | None] = (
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