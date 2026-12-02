import logging
from dataclasses import replace
from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ConflictError, NotFoundError
from app.models.booking import Booking
from app.models.enums import BookingStatus
from app.models.user import User
from app.repositories.booking import BookingRepository
from app.repositories.service import ServiceRepository
from app.schemas.booking import (
    BookingAdminRead,
    BookingCreate,
    BookingFilters,
    BookingRead,
)
from app.schemas.common import Page, Pagination
from app.services.booking_emails import EVENT_CREATED
from app.services.booking_rules import ensure_customer_can_cancel, ensure_transition
from app.tasks.dispatch import notify_booking_event

logger = logging.getLogger(__name__)

MIN_LEAD_TIME = timedelta(hours=1)
MAX_ADVANCE_TIME = timedelta(days=365)
ACTIVE_SLOT_CONSTRAINT = "uq_bookings_active_slot"


class BookingService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.services = ServiceRepository(db)
        self.bookings = BookingRepository(db)

    def create(self, user: User, payload: BookingCreate) -> Booking:
        service = self.services.get_by_id(payload.service_id)
        if service is None or not service.is_active:
            raise NotFoundError("Service not found", code="service_not_found")
        if not service.is_available:
            raise ConflictError(
                "This service is not available for booking right now",
                code="service_unavailable",
            )

        self._validate_schedule(payload.scheduled_at)

        slot = {
            "user_id": user.id,
            "service_id": service.id,
            "scheduled_at": payload.scheduled_at,
        }
        if self.bookings.has_active_duplicate(**slot):
            raise self._duplicate_error()

        try:
            booking = self.bookings.create(
                **slot,
                contact_phone=payload.contact_phone,
                address=payload.address,
                notes=payload.notes,
                total_price=service.price,
            )
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            # Concurrent requests can both pass the check, so the index is the real guard.
            constraint = getattr(getattr(exc.orig, "diag", None), "constraint_name", None)
            if constraint != ACTIVE_SLOT_CONSTRAINT:
                raise
            raise self._duplicate_error() from exc

        logger.info("Created booking id=%s for user id=%s", booking.id, user.id)
        notify_booking_event(booking.id, EVENT_CREATED)
        return self._get_or_404(booking.id)

    def list_for_customer(
        self,
        user: User,
        filters: BookingFilters,
        pagination: Pagination,
    ) -> Page[BookingRead]:
        rows, total = self.bookings.list(
            replace(filters, user_id=user.id),
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return Page[BookingRead].build(
            [BookingRead.model_validate(row) for row in rows],
            total,
            pagination,
        )

    def get_for_customer(self, user: User, booking_id: int) -> Booking:
        booking = self.bookings.get_by_id(booking_id)
        if booking is None or booking.user_id != user.id:
            raise NotFoundError("Booking not found", code="booking_not_found")
        return booking

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self.bookings.get_by_id(booking_id, for_update=True)
        if booking is None or booking.user_id != user.id:
            raise NotFoundError("Booking not found", code="booking_not_found")

        ensure_customer_can_cancel(booking.status, booking.scheduled_at, datetime.now(UTC))

        booking.status = BookingStatus.CANCELLED
        self.db.commit()
        logger.info("Booking id=%s cancelled by customer id=%s", booking.id, user.id)
        notify_booking_event(booking.id, BookingStatus.CANCELLED.value)
        return self._get_or_404(booking.id)

    def list_all(
        self,
        filters: BookingFilters,
        pagination: Pagination,
    ) -> Page[BookingAdminRead]:
        rows, total = self.bookings.list(
            filters,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return Page[BookingAdminRead].build(
            [BookingAdminRead.model_validate(row) for row in rows],
            total,
            pagination,
        )

    def get_for_admin(self, booking_id: int) -> Booking:
        return self._get_or_404(booking_id)

    def update_status(self, booking_id: int, new_status: BookingStatus) -> Booking:
        booking = self.bookings.get_by_id(booking_id, for_update=True)
        if booking is None:
            raise NotFoundError("Booking not found", code="booking_not_found")

        previous_status = booking.status
        ensure_transition(previous_status, new_status)

        booking.status = new_status
        self.db.commit()
        logger.info(
            "Booking id=%s status %s -> %s",
            booking.id,
            previous_status.value,
            new_status.value,
        )
        notify_booking_event(booking.id, new_status.value)
        return self._get_or_404(booking.id)

    def _validate_schedule(self, scheduled_at: datetime) -> None:
        now = datetime.now(UTC)
        if scheduled_at < now + MIN_LEAD_TIME:
            message = "Bookings must be scheduled at least 1 hour in advance"
        elif scheduled_at > now + MAX_ADVANCE_TIME:
            message = "Bookings cannot be scheduled more than a year in advance"
        else:
            return

        raise BadRequestError(
            message,
            code="invalid_schedule",
            details=[{"field": "scheduled_at", "message": message}],
        )

    @staticmethod
    def _duplicate_error() -> ConflictError:
        return ConflictError(
            "You already have a booking for this service at this time",
            code="duplicate_booking",
        )

    def _get_or_404(self, booking_id: int) -> Booking:
        booking = self.bookings.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found", code="booking_not_found")
        return booking
