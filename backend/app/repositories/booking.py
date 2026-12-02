from datetime import datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.enums import BookingStatus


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
