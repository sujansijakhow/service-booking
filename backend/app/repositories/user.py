from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.models.enums import UserRole
from app.models.user import User
from app.repositories.utils import escape_like
from app.schemas.common import SortOrder
from app.schemas.user import UserFilters, UserSortField

SORT_COLUMNS = {
    UserSortField.CREATED_AT: User.created_at,
    UserSortField.EMAIL: User.email,
    UserSortField.FULL_NAME: User.full_name,
}


def _apply_filters(statement: Select, filters: UserFilters) -> Select:
    if filters.search:
        pattern = f"%{escape_like(filters.search)}%"
        statement = statement.where(
            or_(
                User.email.ilike(pattern, escape="\\"),
                User.full_name.ilike(pattern, escape="\\"),
            ),
        )
    if filters.role is not None:
        statement = statement.where(User.role == filters.role)
    if filters.is_active is not None:
        statement = statement.where(User.is_active.is_(filters.is_active))
    return statement


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: int) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email))

    def create(
        self,
        *,
        email: str,
        full_name: str,
        hashed_password: str,
        role: UserRole = UserRole.CUSTOMER,
    ) -> User:
        user = User(
            email=email,
            full_name=full_name,
            hashed_password=hashed_password,
            role=role,
        )
        self.db.add(user)
        self.db.flush()
        return user

    def list(
        self,
        filters: UserFilters,
        *,
        offset: int,
        limit: int,
    ) -> tuple[list[User], int]:
        total = self.db.scalar(_apply_filters(select(func.count(User.id)), filters)) or 0

        sort_column = SORT_COLUMNS[filters.sort_by]
        ordering = sort_column.asc() if filters.order == SortOrder.ASC else sort_column.desc()

        statement = (
            _apply_filters(select(User), filters)
            .order_by(ordering, User.id)
            .offset(offset)
            .limit(limit)
        )
        return list(self.db.scalars(statement).all()), total
