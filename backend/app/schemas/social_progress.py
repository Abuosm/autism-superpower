from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SocialScenarioProgressUpdate(BaseModel):
    selected_choice_id: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    is_completed: bool | None = None

    is_bookmarked: bool | None = None


class SocialScenarioProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    learner_id: int
    scenario_id: str
    selected_choice_id: str | None
    is_completed: bool
    is_bookmarked: bool
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class SocialScenarioProgressListResponse(BaseModel):
    total: int
    progress: list[SocialScenarioProgressResponse]