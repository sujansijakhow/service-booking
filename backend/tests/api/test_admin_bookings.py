from datetime import UTC, datetime, timedelta

import pytest

from app.models.enums import BookingStatus as S

URL = "/api/v1/admin/bookings"


def when(**delta) -> datetime:
    return datetime.now(UTC) + timedelta(**delta)


def ids(response) -> list[int]:
    return [item["id"] for item in response.json()["items"]]


def error_code(response) -> str:
    return response.json()["error"]["code"]


def set_status(client, headers, booking, status: str):
    return client.patch(
        f"{URL}/{booking.id}/status",
        json={"status": status},
        headers=headers,
    )


# Access control


def test_customers_cannot_use_admin_booking_endpoints(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    assert client.get(URL, headers=customer_headers).status_code == 403
    assert client.get(f"{URL}/{booking.id}", headers=customer_headers).status_code == 403
    assert set_status(client, customer_headers, booking, "CONFIRMED").status_code == 403


def test_admin_endpoints_require_authentication(client):
    assert client.get(URL).status_code == 401


# Listing and detail


def test_admin_sees_every_customers_bookings_with_customer_details(
    client,
    customer,
    other_customer,
    admin_headers,
    make_service,
    make_booking,
):
    service = make_service()
    make_booking(customer, service)
    make_booking(other_customer, service)

    response = client.get(URL, headers=admin_headers)

    assert response.json()["total"] == 2
    emails = {item["user"]["email"] for item in response.json()["items"]}
    assert emails == {"customer@example.com", "other@example.com"}


def test_admin_can_filter_by_status_date_and_customer(
    client,
    customer,
    other_customer,
    admin_headers,
    make_service,
    make_booking,
):
    service = make_service()
    pending = make_booking(customer, service, scheduled_at=when(days=2))
    confirmed = make_booking(customer, service, scheduled_at=when(days=6), status=S.CONFIRMED)
    theirs = make_booking(other_customer, service, scheduled_at=when(days=6))

    by_status = client.get(URL, params={"status": "CONFIRMED"}, headers=admin_headers)
    by_date = client.get(
        URL,
        params={
            "date_from": when(days=5).isoformat(),
            "date_to": when(days=8).isoformat(),
        },
        headers=admin_headers,
    )
    by_customer = client.get(
        URL,
        params={"user_id": other_customer.id},
        headers=admin_headers,
    )

    assert ids(by_status) == [confirmed.id]
    assert set(ids(by_date)) == {confirmed.id, theirs.id}
    assert ids(by_customer) == [theirs.id]
    assert pending.id not in ids(by_date)


def test_admin_detail_includes_allowed_transitions(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    response = client.get(f"{URL}/{booking.id}", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["allowed_transitions"] == ["CONFIRMED", "CANCELLED"]
    assert response.json()["user"]["full_name"] == "Test Customer"


def test_unknown_booking_is_404(client, admin_headers):
    assert client.get(f"{URL}/999", headers=admin_headers).status_code == 404
    assert (
        set_status(client, admin_headers, type("B", (), {"id": 999}), "CONFIRMED").status_code
        == 404
    )


# Status updates


def test_admin_can_walk_a_booking_through_its_whole_lifecycle(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    for status in ("CONFIRMED", "IN_PROGRESS", "COMPLETED"):
        response = set_status(client, admin_headers, booking, status)
        assert response.status_code == 200, response.text
        assert response.json()["status"] == status

    assert response.json()["allowed_transitions"] == []


def test_admin_can_cancel_a_pending_or_confirmed_booking(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    service = make_service()
    pending = make_booking(customer, service)
    confirmed = make_booking(customer, service, status=S.CONFIRMED)

    assert set_status(client, admin_headers, pending, "CANCELLED").status_code == 200
    assert set_status(client, admin_headers, confirmed, "CANCELLED").status_code == 200


def test_admin_can_cancel_inside_the_customer_cancellation_window(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service(), scheduled_at=when(minutes=30))

    response = set_status(client, admin_headers, booking, "CANCELLED")

    assert response.status_code == 200


@pytest.mark.parametrize(
    ("current", "target"),
    [
        (S.PENDING, S.IN_PROGRESS),
        (S.PENDING, S.COMPLETED),
        (S.PENDING, S.PENDING),
        (S.CONFIRMED, S.PENDING),
        (S.CONFIRMED, S.COMPLETED),
        (S.IN_PROGRESS, S.CONFIRMED),
        (S.IN_PROGRESS, S.CANCELLED),
        (S.COMPLETED, S.PENDING),
        (S.COMPLETED, S.CANCELLED),
        (S.CANCELLED, S.PENDING),
        (S.CANCELLED, S.CONFIRMED),
    ],
)
def test_invalid_transitions_are_rejected(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
    current,
    target,
):
    booking = make_booking(customer, make_service(), status=current)

    response = set_status(client, admin_headers, booking, target.value)

    assert response.status_code == 409
    assert error_code(response) == "invalid_status_transition"
    details = response.json()["error"]["details"]
    assert details["from"] == current.value
    assert details["to"] == target.value
    assert target.value not in details["allowed"]


def test_rejected_transition_leaves_the_booking_unchanged(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service(), status=S.COMPLETED)

    set_status(client, admin_headers, booking, "PENDING")

    assert client.get(f"{URL}/{booking.id}", headers=admin_headers).json()["status"] == "COMPLETED"


def test_unknown_status_value_is_a_validation_error(
    client,
    customer,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    response = set_status(client, admin_headers, booking, "SHIPPED")

    assert response.status_code == 422
    assert error_code(response) == "validation_error"


def test_customer_sees_the_status_the_admin_set(
    client,
    customer,
    customer_headers,
    admin_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    set_status(client, admin_headers, booking, "CONFIRMED")

    mine = client.get(f"/api/v1/bookings/{booking.id}", headers=customer_headers).json()
    assert mine["status"] == "CONFIRMED"
