from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.enums import BookingStatus

URL = "/api/v1/bookings"


def when(**delta) -> datetime:
    return datetime.now(UTC) + timedelta(**delta)


def payload(service, **overrides) -> dict:
    body = {
        "service_id": service.id,
        "scheduled_at": when(days=2).isoformat(),
        "contact_phone": "+977 9812345678",
        "address": "Baneshwor, Kathmandu",
        "notes": "Please bring supplies",
    }
    body.update(overrides)
    return body


def error_code(response) -> str:
    return response.json()["error"]["code"]


def test_customer_can_create_booking(client, customer_headers, make_service):
    service = make_service(price="49.99")

    response = client.post(URL, json=payload(service), headers=customer_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "PENDING"
    assert body["total_price"] == "49.99"
    assert body["service"]["name"] == service.name
    assert body["notes"] == "Please bring supplies"
    assert body["can_cancel"] is True


def test_price_is_snapshotted_when_booking_is_made(
    client,
    customer_headers,
    admin_headers,
    make_service,
):
    service = make_service(price="50.00")
    created = client.post(URL, json=payload(service), headers=customer_headers).json()

    client.patch(
        f"/api/v1/admin/services/{service.id}",
        json={"price": "80.00"},
        headers=admin_headers,
    )

    fetched = client.get(f"{URL}/{created['id']}", headers=customer_headers).json()
    assert fetched["total_price"] == "50.00"


def test_booking_requires_authentication(client, make_service):
    response = client.post(URL, json=payload(make_service()))

    assert response.status_code == 401


def test_admin_cannot_create_bookings(client, admin_headers, make_service):
    response = client.post(URL, json=payload(make_service()), headers=admin_headers)

    assert response.status_code == 403
    assert error_code(response) == "forbidden"


def test_unknown_service_is_404(client, customer_headers, make_service):
    service = make_service()

    response = client.post(
        URL,
        json=payload(service, service_id=service.id + 100),
        headers=customer_headers,
    )

    assert response.status_code == 404
    assert error_code(response) == "service_not_found"


def test_inactive_service_cannot_be_booked(client, customer_headers, make_service):
    service = make_service(is_active=False)

    response = client.post(URL, json=payload(service), headers=customer_headers)

    assert response.status_code == 404
    assert error_code(response) == "service_not_found"


def test_unavailable_service_cannot_be_booked(client, customer_headers, make_service):
    service = make_service(is_available=False)

    response = client.post(URL, json=payload(service), headers=customer_headers)

    assert response.status_code == 409
    assert error_code(response) == "service_unavailable"


@pytest.mark.parametrize(
    "scheduled_at",
    [when(hours=-3), when(minutes=30), when(days=400)],
    ids=["in the past", "inside the minimum lead time", "too far ahead"],
)
def test_schedule_must_be_within_bounds(
    client,
    customer_headers,
    make_service,
    scheduled_at,
):
    response = client.post(
        URL,
        json=payload(make_service(), scheduled_at=scheduled_at.isoformat()),
        headers=customer_headers,
    )

    assert response.status_code == 400
    assert error_code(response) == "invalid_schedule"
    assert response.json()["error"]["details"][0]["field"] == "scheduled_at"


def test_naive_datetime_is_rejected(client, customer_headers, make_service):
    response = client.post(
        URL,
        json=payload(make_service(), scheduled_at="2030-01-01T10:00:00"),
        headers=customer_headers,
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "phone",
    ["abc", "12", "+", "98-", "9812345678901234567890"],
)
def test_invalid_phone_numbers_are_rejected(client, customer_headers, make_service, phone):
    response = client.post(
        URL,
        json=payload(make_service(), contact_phone=phone),
        headers=customer_headers,
    )

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "contact_phone"


def test_address_must_be_long_enough(client, customer_headers, make_service):
    response = client.post(
        URL,
        json=payload(make_service(), address="abc"),
        headers=customer_headers,
    )

    assert response.status_code == 422


def test_notes_are_optional_and_blank_notes_are_dropped(client, customer_headers, make_service):
    service = make_service()
    first = payload(service, scheduled_at=when(days=2).isoformat(), notes="   ")
    second = {
        key: value
        for key, value in payload(service, scheduled_at=when(days=3).isoformat()).items()
        if key != "notes"
    }

    assert client.post(URL, json=first, headers=customer_headers).json()["notes"] is None
    assert client.post(URL, json=second, headers=customer_headers).json()["notes"] is None


def test_duplicate_booking_for_same_slot_is_rejected(client, customer_headers, make_service):
    body = payload(make_service())

    first = client.post(URL, json=body, headers=customer_headers)
    second = client.post(URL, json=body, headers=customer_headers)

    assert first.status_code == 201
    assert second.status_code == 409
    assert error_code(second) == "duplicate_booking"


def test_same_slot_can_be_rebooked_after_cancelling(client, customer_headers, make_service):
    body = payload(make_service())
    first = client.post(URL, json=body, headers=customer_headers).json()

    cancelled = client.post(f"{URL}/{first['id']}/cancel", headers=customer_headers)
    again = client.post(URL, json=body, headers=customer_headers)

    assert cancelled.status_code == 200
    assert again.status_code == 201


def test_different_time_or_customer_is_not_a_duplicate(
    client,
    customer_headers,
    other_headers,
    make_service,
):
    service = make_service()
    body = payload(service)

    assert client.post(URL, json=body, headers=customer_headers).status_code == 201
    later = payload(service, scheduled_at=when(days=4).isoformat())
    assert client.post(URL, json=later, headers=customer_headers).status_code == 201
    assert client.post(URL, json=body, headers=other_headers).status_code == 201


def test_database_index_rejects_duplicate_active_slots(
    db,
    customer,
    make_service,
    make_booking,
):
    service = make_service()
    slot = when(days=3)
    make_booking(customer, service, scheduled_at=slot)

    with pytest.raises(IntegrityError):
        make_booking(customer, service, scheduled_at=slot)
    db.rollback()

    # A cancelled booking in the same slot does not block anything
    make_booking(customer, service, scheduled_at=when(days=9), status=BookingStatus.CANCELLED)
    make_booking(customer, service, scheduled_at=when(days=9))
