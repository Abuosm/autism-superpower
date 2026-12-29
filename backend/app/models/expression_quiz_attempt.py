
from datetime import datetime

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


class ExpressionQuizAttempt(Base):
    __tablename__ = "expression_quiz_attempts"

    __table_args__ = (
        CheckConstraint(
            "score >= 0 AND score <= total_questions",
            name="ck_expression_attempt_score",
        ),
        CheckConstraint(
            "total_questions > 0",
            name="ck_expression_attempt_total",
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

    activity_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )

    score: Mapped[int] = mapped_column(
        nullable=False,
    )

    total_questions: Mapped[int] = mapped_column(
        nullable=False,
    )

    answers: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
    )

    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
