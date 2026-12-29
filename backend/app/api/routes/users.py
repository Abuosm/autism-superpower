
from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user, require_roles
from app.models.user import User
from app.schemas.auth import UserResponse


router = APIRouter()


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.get("/educator-area")
def educator_area(
    current_user: User = Depends(
        require_roles("educator", "admin")
    ),
):
    return {
        "success": True,
        "message": "Welcome to the educator area.",
        "user": current_user.full_name,
        "role": current_user.role,
    }


@router.get("/admin-area")
def admin_area(
    current_user: User = Depends(
        require_roles("admin")
    ),
):
    return {
        "success": True,
        "message": "Welcome to the admin area.",
        "user": current_user.full_name,
        "role": current_user.role,
    }
