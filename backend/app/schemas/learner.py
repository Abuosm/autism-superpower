from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class LearnerPreferencesUpdate(BaseModel):
    """Fields a learner can update in their preference settings."""

    communication_preferences: dict[str, Any] | None = None
    sensory_preferences: dict[str, Any] | None = None
    learning_preferences: dict[str, Any] | None = None


class LearnerProfileUpdate(LearnerPreferencesUpdate):
    """Fields a learner can update in their profile."""

    preferred_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )


class LearnerProfileResponse(BaseModel):
    """Complete learner profile returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    preferred_name: str | None = None
    communication_preferences: dict[str, Any] | None = None
    sensory_preferences: dict[str, Any] | None = None
    learning_preferences: dict[str, Any] | None = None


class LearnerPreferencesResponse(BaseModel):
    """Preference settings returned separately from the profile."""

    model_config = ConfigDict(from_attributes=True)

    communication_preferences: dict[str, Any] | None = None
    sensory_preferences: dict[str, Any] | None = None
    learning_preferences: dict[str, Any] | None = None