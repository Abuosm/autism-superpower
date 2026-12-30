from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


ActivityType = Literal[
    "lesson",
    "social_scenario",
    "expression_activity",
    "ar_activity",
]

PathwayAction = Literal[
    "accept",
    "start",
    "skip",
    "repeat",
    "reorder",
    "complete",
    "stop",
]


class LearningGoalCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Goal title must contain at least 2 characters.")

        return value


class LearningGoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    learner_id: int
    title: str
    description: str | None
    is_active: bool


class GoalActivityMappingCreate(BaseModel):
    activity_type: ActivityType
    activity_key: str = Field(min_length=1, max_length=120)
    relevance_weight: float = Field(default=1.0, ge=0.0, le=1.0)
    preference_requirements: dict[str, Any] | None = None

    @field_validator("activity_key")
    @classmethod
    def validate_activity_key(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Activity key cannot be empty.")

        return value


class GoalActivityMappingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    goal_id: int
    activity_type: str
    activity_key: str
    relevance_weight: float
    preference_requirements: dict[str, Any] | None
    is_active: bool


class PathwayStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sequence_order: int
    activity_type: str
    activity_key: str
    title: str
    rationale: str | None
    relevance_score: float
    preference_match_score: float
    status: str


class LearningPathwayResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    learner_id: int
    goal_id: int
    status: str
    algorithm_version: str
    preference_snapshot: dict[str, Any] | None
    steps: list[PathwayStepResponse]


class PathwayGenerationResponse(BaseModel):
    pathway: LearningPathwayResponse
    eligible_activity_count: int
    excluded_activity_count: int


class PathwayActionRequest(BaseModel):
    action: PathwayAction
    step_id: int | None = None
    target_sequence_order: int | None = Field(default=None, ge=1)
    idempotency_key: str | None = Field(default=None, max_length=120)

    @field_validator("idempotency_key")
    @classmethod
    def validate_idempotency_key(
        cls,
        value: str | None,
    ) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError("Idempotency key cannot be empty.")

        return value


class PathwayActionResponse(BaseModel):
    pathway: LearningPathwayResponse
    event_id: int
    replayed: bool