from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class CaregiverLinkRequest(BaseModel):
    learner_email: EmailStr


class CaregiverLinkDecision(BaseModel):
    decision: Literal["approved", "rejected"]


class CaregiverLinkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    caregiver_id: int
    learner_id: int
    status: str


class EducatorAssignmentRequest(BaseModel):
    educator_email: EmailStr
    learner_email: EmailStr


class RelationshipMessage(BaseModel):
    message: str