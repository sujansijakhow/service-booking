from fastapi import APIRouter, Depends

from app.api.deps import DbSession, PaginationParams, UserFilterParams, require_roles
from app.models.enums import UserRole
from app.schemas.common import Page
from app.schemas.user import UserRead
from app.services.user_service import UserService

router = APIRouter(
    prefix="/admin/users",
    tags=["admin: users"],
    dependencies=[Depends(require_roles(UserRole.ADMIN))],
)


@router.get("", response_model=Page[UserRead])
def list_users(
    db: DbSession,
    filters: UserFilterParams,
    pagination: PaginationParams,
) -> Page[UserRead]:
    return UserService(db).list(filters, pagination)
