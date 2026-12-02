from sqlalchemy.orm import Session

from app.repositories.user import UserRepository
from app.schemas.common import Page, Pagination
from app.schemas.user import UserFilters, UserRead


class UserService:
    def __init__(self, db: Session) -> None:
        self.users = UserRepository(db)

    def list(self, filters: UserFilters, pagination: Pagination) -> Page[UserRead]:
        rows, total = self.users.list(
            filters,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return Page[UserRead].build(
            [UserRead.model_validate(row) for row in rows],
            total,
            pagination,
        )
