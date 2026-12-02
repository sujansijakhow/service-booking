from datetime import datetime, timedelta

from app.core.exceptions import AppError, ConflictError
from app.models.enums import BookingStatus

CUSTOMER_CANCELLATION_CUTOFF = timedelta(hours=2)

ALLOWED_TRANSITIONS: dict[BookingStatus, frozenset[BookingStatus]] = {
    BookingStatus.PENDING: frozenset({BookingStatus.CONFIRMED, BookingStatus.CANCELLED}),
    BookingStatus.CONFIRMED: frozenset(
        {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    ),
    BookingStatus.IN_PROGRESS: frozenset({BookingStatus.COMPLETED}),
    BookingStatus.COMPLETED: frozenset(),
    BookingStatus.CANCELLED: frozenset(),
}


def available_transitions(current: BookingStatus) -> list[BookingStatus]:
    return [status for status in BookingStatus if status in ALLOWED_TRANSITIONS[current]]


def can_transition(current: BookingStatus, target: BookingStatus) -> bool:
    return target in ALLOWED_TRANSITIONS[current]


def ensure_transition(current: BookingStatus, target: BookingStatus) -> None:
    if can_transition(current, target):
        return

    raise ConflictError(
        f"A {current.value} booking cannot be changed to {target.value}",
        code="invalid_status_transition",
        details={
            "from": current.value,
            "to": target.value,
            "allowed": [status.value for status in available_transitions(current)],
        },
    )


def ensure_customer_can_cancel(
    status: BookingStatus,
    scheduled_at: datetime,
    now: datetime,
) -> None:
    ensure_transition(status, BookingStatus.CANCELLED)

    if scheduled_at - now < CUSTOMER_CANCELLATION_CUTOFF:
        raise ConflictError(
            "Bookings can only be cancelled at least 2 hours before the scheduled time",
            code="cancellation_window_closed",
        )


def can_customer_cancel(status: BookingStatus, scheduled_at: datetime, now: datetime) -> bool:
    try:
        ensure_customer_can_cancel(status, scheduled_at, now)
    except AppError:
        return False
    return True
