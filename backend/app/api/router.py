
from fastapi import APIRouter

from app.api.routes import (
    health,
    auth,
    users,
    learners,
    caregiver_links,
    educator_assignments,
    learning,
    progress,
    social_progress,
    expression_progress,
    ai_assistant,
    pathways,
)

api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(learners.router)
api_router.include_router(caregiver_links.router)
api_router.include_router(educator_assignments.router)
api_router.include_router(learning.router)
api_router.include_router(progress.router)
api_router.include_router(social_progress.router)
api_router.include_router(expression_progress.router)
api_router.include_router(ai_assistant.router)
api_router.include_router(pathways.router)