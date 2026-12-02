from zoneinfo import ZoneInfo

from app.core.config import get_settings
from app.core.email import OutgoingEmail
from app.models.booking import Booking
from app.models.enums import BookingStatus

EVENT_CREATED = "CREATED"

EVENTS: dict[str, tuple[str, str]] = {
    EVENT_CREATED: (
        "received",
        "We have received your booking request. It is now waiting for confirmation.",
    ),
    BookingStatus.CONFIRMED.value: (
        "confirmed",
        "Good news, your booking has been confirmed.",
    ),
    BookingStatus.IN_PROGRESS.value: (
        "in progress",
        "Our team has started working on your booking.",
    ),
    BookingStatus.COMPLETED.value: (
        "completed",
        "Your booking is complete. Thank you for choosing us.",
    ),
    BookingStatus.CANCELLED.value: (
        "cancelled",
        "Your booking has been cancelled.",
    ),
}


def is_known_event(event: str) -> bool:
    return event in EVENTS


def build_booking_email(booking: Booking, event: str) -> OutgoingEmail:
    settings = get_settings()
    label, sentence = EVENTS[event]

    timezone = ZoneInfo(settings.display_timezone)
    local_time = booking.scheduled_at.astimezone(timezone)
    when = f"{local_time:%A, %d %B %Y, %I:%M %p} ({settings.display_timezone})"

    body = "\n".join(
        [
            f"Hi {booking.user.full_name},",
            "",
            sentence,
            "",
            f"Booking #{booking.id}",
            f"Service: {booking.service.name}",
            f"When: {when}",
            f"Address: {booking.address}",
            f"Total: {booking.total_price}",
            "",
            f"View your bookings: {settings.frontend_url}/my-bookings",
        ],
    )

    # The subject deliberately contains no user-entered text, so it can never carry
    # header-injection characters
    return OutgoingEmail(
        to=booking.user.email,
        subject=f"Booking #{booking.id} {label}",
        body=body,
    )
