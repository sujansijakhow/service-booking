from datetime import datetime
from decimal import Decimal

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.enums import BookingStatus
from app.schemas.booking import BookingFilters, BookingSortField
from app.schemas.common import SortOrder

SORT_COLUMNS = {
    BookingSortField.SCHEDULED_AT: Booking.scheduled_at,
    BookingSortField.CREATED_AT: Booking.created_at,
    BookingSortField.TOTAL_PRICE: Booking.total_price,
}


def _apply_filters(statement: Select, filters: BookingFilters) -> Select:
    if filters.user_id is not None:
        statement = statement.where(Booking.user_id == filters.user_id)
    if filters.service_id is not None:
        statement = statement.where(Booking.service_id == filters.service_id)
    if filters.status is not None:
        statement = statement.where(Booking.status == filters.status)
    if filters.date_from is not None:
        statement = statement.where(Booking.scheduled_at >= filters.date_from)
    if filters.date_to is not None:
        statement = statement.where(Booking.scheduled_at < filters.date_to)
    return statement


class BookingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, booking_id: int, *, for_update: bool = False) -> Booking | None:
        # Both foreign keys are NOT NULL, so inner joins are safe. They also let
        # FOR UPDATE work, since Postgres refuses it on the nullable side of an outer join.
        statement = (
            select(Booking)
            .options(
                joinedload(Booking.service, innerjoin=True),
                joinedload(Booking.user, innerjoin=True),
            )
            .where(Booking.id == booking_id)
            .execution_options(populate_existing=True)
        )
        if for_update:
            statement = statement.with_for_update(of=Booking)
        return self.db.scalar(statement)

    def has_active_duplicate(
        self,
        *,
        user_id: int,
        service_id: int,
        scheduled_at: datetime,
    ) -> bool:
        statement = (
            select(Booking.id)
            .where(
                Booking.user_id == user_id,
                Booking.service_id == service_id,
                Booking.scheduled_at == scheduled_at,
                Booking.status != BookingStatus.CANCELLED,
            )
            .limit(1)
        )
        return self.db.scalar(statement) is not None

    def create(
        self,
        *,
        user_id: int,
        service_id: int,
        scheduled_at: datetime,
        contact_phone: str,
        address: str,
        notes: str | None,
        total_price: Decimal,
    ) -> Booking:
        booking = Booking(
            user_id=user_id,
            service_id=service_id,
            scheduled_at=scheduled_at,
            contact_phone=contact_phone,
            address=address,
            notes=notes,
            total_price=total_price,
        )
        self.db.add(booking)
        self.db.flush()
        return booking

    def list(
        self,
        filters: BookingFilters,
        *,
        offset: int,
        limit: int,
    ) -> tuple[list[Booking], int]:
        total = self.db.scalar(_apply_filters(select(func.count(Booking.id)), filters)) or 0

        sort_column = SORT_COLUMNS[filters.sort_by]
        ordering = sort_column.asc() if filters.order == SortOrder.ASC else sort_column.desc()

        statement = (
            _apply_filters(select(Booking), filters)
            .options(
                joinedload(Booking.service, innerjoin=True),
                joinedload(Booking.user, innerjoin=True),
            )
            .order_by(ordering, Booking.id)
            .offset(offset)
            .limit(limit)
        )
        return list(self.db.scalars(statement).all()), total
