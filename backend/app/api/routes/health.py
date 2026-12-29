
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db


router = APIRouter()


@router.get("/")
def health_check():
    return {
        "success": True,
        "message": "Autism Superpower backend is running!",
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/database")
def database_health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "success": True,
            "message": "MySQL database connected successfully!",
            "database": "autism_superpower",
            "status": "connected",
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail={
                "success": False,
                "message": "Database connection failed.",
                "status": "disconnected",
            },
        )
