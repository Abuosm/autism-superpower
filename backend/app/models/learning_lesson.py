
from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class LearningLesson(Base):
    __tablename__ = "learning_lessons"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    slug: Mapped[str] = mapped_column(
        String(120),
        unique=True,
        index=True,
        nullable=False
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    category_id: Mapped[int] = mapped_column(
        ForeignKey(
            "learning_categories.id",
            ondelete="RESTRICT"
        ),
        nullable=False,
        index=True
    )

    duration_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    color: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    summary: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    sections: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON,
        nullable=False
    )

    activity: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    sort_order: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    is_published: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    category: Mapped["LearningCategory"] = relationship(
        "LearningCategory",
        back_populates="lessons"
    )
