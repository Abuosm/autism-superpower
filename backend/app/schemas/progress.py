
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LessonProgressUpdate(BaseModel):
    is_completed: bool | None = None
    is_bookmarked: bool | None = None


class LessonProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    learner_id: int
    lesson_id: int
    is_completed: bool
    is_bookmarked: bool
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class LessonProgressListResponse(BaseModel):
    total: int
    progress: list[LessonProgressResponse]
