from datetime import UTC, datetime, timedelta

from app.models.enums import BookingStatus as S

URL = "/api/v1/bookings"
ADMIN = "/api/v1/admin/bookings"


def payload(service) -> dict:
    return {
        "service_id": service.id,
        "scheduled_at": (datetime.now(UTC) + timedelta(days=2)).isoformat(),
        "contact_phone": "+977 9812345678",
        "address": "Baneshwor, Kathmandu",
    }


def test_creating_a_booking_notifies_the_customer(
    client,
    customer_headers,
    make_service,
    notifications,
):
    response = client.post(URL, json=payload(make_service()), headers=customer_headers)

    assert notifications == [(response.json()["id"], "CREATED")]


def test_a_rejected_booking_sends_nothing(client, customer_headers, make_service, notifications):
    service = make_service(is_available=False)

    client.post(URL, json=payload(service), headers=customer_headers)

    assert notifications == []


def test_a_duplicate_booking_only_notifies_once(
    client,
    customer_headers,
    make_service,
    notifications,
):
    body = payload(make_service())

    client.post(URL, json=body, headers=customer_headers)
    client.post(URL, json=body, headers=customer_headers)

    assert len(notifications) == 1


def test_customer_cancellation_notifies_once(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
    notifications,
):
    booking = make_booking(customer, make_service())

    client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)
    client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert notifications == [(booking.id, "CANCELLED")]


def test_admin_status_changes_notify_the_customer(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
    notifications,
):
    booking = make_booking(customer, make_service())

    for status in ("CONFIRMED", "IN_PROGRESS", "COMPLETED"):
        client.patch(
            f"{ADMIN}/{booking.id}/status",
            json={"status": status},
            headers=admin_headers,
        )

    assert notifications == [
        (booking.id, "CONFIRMED"),
        (booking.id, "IN_PROGRESS"),
        (booking.id, "COMPLETED"),
    ]


def test_an_invalid_transition_sends_nothing(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
    notifications,
):
    booking = make_booking(customer, make_service(), status=S.COMPLETED)

    client.patch(
        f"{ADMIN}/{booking.id}/status",
        json={"status": "PENDING"},
        headers=admin_headers,
    )

    assert notifications == []
