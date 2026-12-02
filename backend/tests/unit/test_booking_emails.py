from datetime import UTC, datetime

import pytest

from app.models.enums import BookingStatus
from app.repositories.booking import BookingRepository
from app.services.booking_emails import EVENT_CREATED, EVENTS, build_booking_email


def load(db, booking):
    return BookingRepository(db).get_by_id(booking.id)


def test_email_is_addressed_to_the_customer_with_the_booking_details(
    db,
    customer,
    make_service,
    make_booking,
):
    booking = make_booking(
        customer,
        make_service(name="Home Deep Cleaning", price="3500.00"),
        address="Baneshwor, Kathmandu",
    )

    email = build_booking_email(load(db, booking), EVENT_CREATED)

    assert email.to == "customer@example.com"
    assert email.subject == f"Booking #{booking.id} received"
    assert "Hi Test Customer," in email.body
    assert "Home Deep Cleaning" in email.body
    assert "Baneshwor, Kathmandu" in email.body
    assert "3500.00" in email.body


def test_time_is_shown_in_nepal_time(db, customer, make_service, make_booking):
    booking = make_booking(
        customer,
        make_service(),
        scheduled_at=datetime(2030, 1, 1, 4, 15, tzinfo=UTC),
    )

    email = build_booking_email(load(db, booking), EVENT_CREATED)

    assert "Tuesday, 01 January 2030, 10:00 AM (Asia/Kathmandu)" in email.body


@pytest.mark.parametrize(
    ("event", "label"),
    [
        (EVENT_CREATED, "received"),
        ("CONFIRMED", "confirmed"),
        ("IN_PROGRESS", "in progress"),
        ("COMPLETED", "completed"),
        ("CANCELLED", "cancelled"),
    ],
)
def test_every_event_has_its_own_subject(db, customer, make_service, make_booking, event, label):
    booking = make_booking(customer, make_service())

    email = build_booking_email(load(db, booking), event)

    assert email.subject == f"Booking #{booking.id} {label}"


def test_every_booking_status_has_a_notification():
    assert {status.value for status in BookingStatus} - {"PENDING"} <= set(EVENTS)


def test_subject_never_contains_user_entered_text(db, make_user, make_service, make_booking):
    customer = make_user(email="evil@example.com", full_name="Evil\nBcc: victim@example.com")
    booking = make_booking(customer, make_service(name="Sneaky\nBcc: victim@example.com"))

    email = build_booking_email(load(db, booking), "CONFIRMED")

    assert "\n" not in email.subject
    assert "Evil" not in email.subject
    assert "Sneaky" not in email.subject
