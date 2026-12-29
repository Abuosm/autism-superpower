
from pydantic import BaseModel, ConfigDict


class LearningCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str | None
    sort_order: int


class LearningLessonCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class LearningLessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    duration_minutes: int
    color: str
    summary: str
    sections: list[dict[str, str]]
    activity: str
    sort_order: int
    category: LearningLessonCategoryResponse


class LearningLessonListResponse(BaseModel):
    total: int
    lessons: list[LearningLessonResponse]
