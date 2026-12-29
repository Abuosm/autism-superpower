
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.models import LearningCategory, LearningLesson
from app.schemas.learning import (
    LearningCategoryResponse,
    LearningLessonListResponse,
    LearningLessonResponse,
)

router = APIRouter(
    prefix="/learning",
    tags=["Learning Library"],
)


@router.get(
    "/categories",
    response_model=list[LearningCategoryResponse],
)
def get_learning_categories(
    db: Session = Depends(get_db),
):
    statement = (
        select(LearningCategory)
        .where(LearningCategory.is_active.is_(True))
        .order_by(LearningCategory.sort_order)
    )

    return db.scalars(statement).all()


@router.get(
    "/lessons",
    response_model=LearningLessonListResponse,
)
def get_learning_lessons(
    category: str | None = Query(
        default=None,
        description="Filter by category slug, e.g. daily-routines",
    ),
    search: str | None = Query(
        default=None,
        min_length=1,
        description="Search lesson titles and summaries",
    ),
    db: Session = Depends(get_db),
):
    statement = (
        select(LearningLesson)
        .join(LearningLesson.category)
        .options(selectinload(LearningLesson.category))
        .where(
            LearningLesson.is_published.is_(True),
            LearningCategory.is_active.is_(True),
        )
    )

    if category:
        statement = statement.where(
            LearningCategory.slug == category
        )

    if search:
        search_term = f"%{search.strip()}%"
        statement = statement.where(
            or_(
                LearningLesson.title.ilike(search_term),
                LearningLesson.summary.ilike(search_term),
            )
        )

    statement = statement.order_by(LearningLesson.sort_order)

    lessons = db.scalars(statement).all()

    return {
        "total": len(lessons),
        "lessons": lessons,
    }


@router.get(
    "/lessons/{lesson_slug}",
    response_model=LearningLessonResponse,
)
def get_learning_lesson(
    lesson_slug: str,
    db: Session = Depends(get_db),
):
    statement = (
        select(LearningLesson)
        .join(LearningLesson.category)
        .options(selectinload(LearningLesson.category))
        .where(
            LearningLesson.slug == lesson_slug,
            LearningLesson.is_published.is_(True),
            LearningCategory.is_active.is_(True),
        )
    )

    lesson = db.scalar(statement)

    if lesson is None:
        raise HTTPException(
            status_code=404,
            detail="Learning lesson not found.",
        )

    return lesson
