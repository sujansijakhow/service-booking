from decimal import Decimal
from typing import Annotated

from fastapi import Depends, Path, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import AwareDatetime
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.enums import BookingStatus, UserRole
from app.models.user import User
from app.repositories.user import UserRepository
from app.schemas.booking import BookingFilters, BookingSortField
from app.schemas.common import Pagination, SortOrder
from app.schemas.service import ServiceFilters, ServiceSortField
from app.schemas.user import UserFilters, UserSortField

bearer_scheme = HTTPBearer(auto_error=False)
DbSession = Annotated[Session, Depends(get_db)]
IdPath = Annotated[int, Path(ge=1, le=2_147_483_647)]
PriceQuery = Annotated[
    Decimal | None,
    Query(ge=0, max_digits=10, decimal_places=2, allow_inf_nan=False),
]


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: DbSession,
) -> User:
    if credentials is None:
        raise UnauthorizedError("Not authenticated", code="not_authenticated")

    payload = decode_access_token(credentials.credentials)

    try:
        user_id = int(payload["sub"])
    except (KeyError, ValueError) as exc:
        raise UnauthorizedError("Invalid access token", code="invalid_token") from exc

    # Role and active flag come from the database, not the token, so deactivating
    # a user or changing their role takes effect immediately
    user = UserRepository(db).get_by_id(user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Invalid access token", code="invalid_token")

    return user


def get_pagination(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 10,
) -> Pagination:
    return Pagination(page=page, page_size=page_size)


def get_service_filters(
    search: Annotated[str | None, Query(max_length=100)] = None,
    category: Annotated[str | None, Query(max_length=80)] = None,
    min_price: PriceQuery = None,
    max_price: PriceQuery = None,
    is_available: bool | None = None,
    sort_by: ServiceSortField = ServiceSortField.NAME,
    order: SortOrder = SortOrder.ASC,
) -> ServiceFilters:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise BadRequestError(
            "min_price cannot be greater than max_price",
            code="invalid_price_range",
        )

    return ServiceFilters(
        search=(search or "").strip() or None,
        category=(category or "").strip() or None,
        min_price=min_price,
        max_price=max_price,
        is_available=is_available,
        sort_by=sort_by,
        order=order,
    )


def get_booking_filters(
    status: BookingStatus | None = None,
    date_from: Annotated[
        AwareDatetime | None,
        Query(description="Inclusive. ISO 8601 with a timezone offset."),
    ] = None,
    date_to: Annotated[
        AwareDatetime | None,
        Query(description="Exclusive. ISO 8601 with a timezone offset."),
    ] = None,
    service_id: Annotated[int | None, Query(ge=1, le=2_147_483_647)] = None,
    sort_by: BookingSortField = BookingSortField.SCHEDULED_AT,
    order: SortOrder = SortOrder.DESC,
) -> BookingFilters:
    if date_from is not None and date_to is not None and date_from >= date_to:
        raise BadRequestError(
            "date_from must be earlier than date_to",
            code="invalid_date_range",
        )

    return BookingFilters(
        status=status,
        date_from=date_from,
        date_to=date_to,
        service_id=service_id,
        sort_by=sort_by,
        order=order,
    )


def get_user_filters(
    search: Annotated[str | None, Query(max_length=100)] = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
    sort_by: UserSortField = UserSortField.CREATED_AT,
    order: SortOrder = SortOrder.DESC,
) -> UserFilters:
    return UserFilters(
        search=(search or "").strip() or None,
        role=role,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
    )


PaginationParams = Annotated[Pagination, Depends(get_pagination)]
ServiceFilterParams = Annotated[ServiceFilters, Depends(get_service_filters)]
BookingFilterParams = Annotated[BookingFilters, Depends(get_booking_filters)]
UserFilterParams = Annotated[UserFilters, Depends(get_user_filters)]


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_roles(*roles: UserRole):
    def checker(current_user: CurrentUser) -> User:
        if current_user.role not in roles:
            raise ForbiddenError()
        return current_user

    return checker


AdminUser = Annotated[User, Depends(require_roles(UserRole.ADMIN))]
CustomerUser = Annotated[User, Depends(require_roles(UserRole.CUSTOMER))]
