
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


AnswerChoice = Annotated[int, Field(ge=0, le=2)]


class ExpressionQuizAttemptCreate(BaseModel):
    activity_id: Literal["expression-basics-v1"]
    answers: list[AnswerChoice] = Field(
        min_length=3,
        max_length=3,
    )


class ExpressionQuizAttemptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    learner_id: int
    activity_id: str
    score: int
    total_questions: int
    answers: list[int]
    completed_at: datetime
    created_at: datetime


class ExpressionQuizAttemptListResponse(BaseModel):
    total: int
    attempts: list[ExpressionQuizAttemptResponse]


class ExpressionProgressSummaryResponse(BaseModel):
    total_attempts: int
    best_score: int
    latest_score: int
    average_score: float
    total_questions: int
