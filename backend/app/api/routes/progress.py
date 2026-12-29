
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.learning_lesson import LearningLesson
from app.models.learner_lesson_progress import LearnerLessonProgress
from app.models.user import User
from app.schemas.progress import (
    LessonProgressListResponse,
    LessonProgressResponse,
    LessonProgressUpdate,
)

router = APIRouter(
    prefix="/learner-progress",
    tags=["Learner Progress"],
)

learner_required = require_roles("learner")


@router.get(
    "/",
    response_model=LessonProgressListResponse,
)
def get_my_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    records = (
        db.query(LearnerLessonProgress)
        .filter(LearnerLessonProgress.learner_id == current_user.id)
        .order_by(LearnerLessonProgress.updated_at.desc())
        .all()
    )

    return {
        "total": len(records),
        "progress": records,
    }


@router.get(
    "/{lesson_id}",
    response_model=LessonProgressResponse,
)
def get_lesson_progress(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    lesson = db.query(LearningLesson).filter(
        LearningLesson.id == lesson_id,
        LearningLesson.is_published.is_(True),
    ).first()

    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found.",
        )

    record = db.query(LearnerLessonProgress).filter(
        LearnerLessonProgress.learner_id == current_user.id,
        LearnerLessonProgress.lesson_id == lesson_id,
    ).first()

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Progress record not found for this lesson.",
        )

    return record


@router.put(
    "/{lesson_id}",
    response_model=LessonProgressResponse,
)
def update_lesson_progress(
    lesson_id: int,
    payload: LessonProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    lesson = db.query(LearningLesson).filter(
        LearningLesson.id == lesson_id,
        LearningLesson.is_published.is_(True),
    ).first()

    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found.",
        )

    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one progress field to update.",
        )

    record = db.query(LearnerLessonProgress).filter(
        LearnerLessonProgress.learner_id == current_user.id,
        LearnerLessonProgress.lesson_id == lesson_id,
    ).first()

    if record is None:
        record = LearnerLessonProgress(
            learner_id=current_user.id,
            lesson_id=lesson_id,
            is_completed=False,
            is_bookmarked=False,
        )
        db.add(record)

    if "is_completed" in updates:
        record.is_completed = updates["is_completed"]

        if updates["is_completed"]:
            record.completed_at = datetime.now(timezone.utc)
        else:
            record.completed_at = None

    if "is_bookmarked" in updates:
        record.is_bookmarked = updates["is_bookmarked"]

    try:
        db.commit()
        db.refresh(record)
    except Exception:
        db.rollback()
        raise

    return record
