from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.sql import func

from app.core.database import Base


class CaregiverLearnerLink(Base):
    __tablename__ = "caregiver_learner_links"

    __table_args__ = (
        UniqueConstraint(
            "caregiver_id",
            "learner_id",
            name="uq_caregiver_learner",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    caregiver_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    learner_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    status = Column(
        String(20),
        nullable=False,
        default="pending",
        index=True,
    )

    requested_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    responded_at = Column(
        DateTime(timezone=True),
        nullable=True,
    )