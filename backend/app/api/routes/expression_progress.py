
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.activity_registry import EXPRESSION_ACTIVITY_IDS
from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models.expression_quiz_attempt import ExpressionQuizAttempt
from app.models.user import User
from app.schemas.expression_progress import (
    ExpressionQuizAttemptCreate,
    ExpressionQuizAttemptListResponse,
    ExpressionQuizAttemptResponse,
    ExpressionProgressSummaryResponse,
)

router = APIRouter(
    prefix="/expression-progress",
    tags=["Expression Explorer Progress"],
)

learner_required = require_roles("learner")

# Answer indices from the existing ExpressionExplorer.tsx quiz.
ACTIVITY_ANSWER_KEYS = {
    activity_id: [1, 2, 1]
    for activity_id in EXPRESSION_ACTIVITY_IDS
}


@router.post(
    "/attempts",
    response_model=ExpressionQuizAttemptResponse,
    status_code=status.HTTP_201_CREATED,
)
def save_expression_attempt(
    payload: ExpressionQuizAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    answer_key = ACTIVITY_ANSWER_KEYS.get(payload.activity_id)

    if answer_key is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expression activity not found.",
        )

    if len(payload.answers) != len(answer_key):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The submitted answer count is invalid.",
        )

    score = sum(
        submitted == correct
        for submitted, correct in zip(payload.answers, answer_key)
    )

    attempt = ExpressionQuizAttempt(
        learner_id=current_user.id,
        activity_id=payload.activity_id,
        answers=payload.answers,
        score=score,
        total_questions=len(answer_key),
    )

    try:
        db.add(attempt)
        db.commit()
        db.refresh(attempt)
    except Exception:
        db.rollback()
        raise

    return attempt


@router.get(
    "/",
    response_model=ExpressionQuizAttemptListResponse,
)
def get_my_expression_attempts(
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    records = (
        db.query(ExpressionQuizAttempt)
        .filter(
            ExpressionQuizAttempt.learner_id == current_user.id
        )
        .order_by(
            ExpressionQuizAttempt.created_at.desc()
        )
        .all()
    )

    return {
        "total": len(records),
        "attempts": records,
    }


@router.get(
    "/summary",
    response_model=ExpressionProgressSummaryResponse,
)
def get_my_expression_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(learner_required),
):
    records = (
        db.query(ExpressionQuizAttempt)
        .filter(
            ExpressionQuizAttempt.learner_id == current_user.id
        )
        .order_by(
            ExpressionQuizAttempt.created_at.desc()
        )
        .all()
    )

    if not records:
        return {
            "total_attempts": 0,
            "best_score": 0,
            "latest_score": 0,
            "average_score": 0.0,
            "total_questions": 0,
        }

    return {
        "total_attempts": len(records),
        "best_score": max(record.score for record in records),
        "latest_score": records[0].score,
        "average_score": round(
            sum(record.score for record in records) / len(records),
            2,
        ),
        "total_questions": records[0].total_questions,
    }
