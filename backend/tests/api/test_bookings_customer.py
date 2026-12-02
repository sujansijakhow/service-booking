from datetime import UTC, datetime, timedelta

from sqlalchemy import event

from app.db.session import engine
from app.models.enums import BookingStatus as S

URL = "/api/v1/bookings"


def when(**delta) -> datetime:
    return datetime.now(UTC) + timedelta(**delta)


def ids(response) -> list[int]:
    return [item["id"] for item in response.json()["items"]]


def error_code(response) -> str:
    return response.json()["error"]["code"]


def count_queries(action) -> int:
    statements: list[str] = []

    def record(conn, cursor, statement, parameters, context, executemany):
        statements.append(statement)

    event.listen(engine, "before_cursor_execute", record)
    try:
        action()
    finally:
        event.remove(engine, "before_cursor_execute", record)
    return len(statements)


# Listing


def test_customer_sees_only_their_own_bookings(
    client,
    customer,
    other_customer,
    customer_headers,
    make_service,
    make_booking,
):
    service = make_service()
    mine = make_booking(customer, service)
    make_booking(other_customer, service)

    response = client.get(URL, headers=customer_headers)

    assert ids(response) == [mine.id]
    assert response.json()["total"] == 1


def test_default_order_is_soonest_scheduled_last(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    service = make_service()
    day5 = make_booking(customer, service, scheduled_at=when(days=5))
    day1 = make_booking(customer, service, scheduled_at=when(days=1))
    day3 = make_booking(customer, service, scheduled_at=when(days=3))

    response = client.get(URL, headers=customer_headers)

    assert ids(response) == [day5.id, day3.id, day1.id]


def test_sort_ascending_by_price(client, customer, customer_headers, make_service, make_booking):
    cheap = make_booking(customer, make_service(name="Cheap", price="10.00"))
    pricey = make_booking(customer, make_service(name="Pricey", price="90.00"))

    response = client.get(
        URL,
        params={"sort_by": "total_price", "order": "asc"},
        headers=customer_headers,
    )

    assert ids(response) == [cheap.id, pricey.id]


def test_filter_by_status(client, customer, customer_headers, make_service, make_booking):
    service = make_service()
    make_booking(customer, service)
    done = make_booking(customer, service, status=S.COMPLETED)

    response = client.get(URL, params={"status": "COMPLETED"}, headers=customer_headers)

    assert ids(response) == [done.id]


def test_filter_by_date_range(client, customer, customer_headers, make_service, make_booking):
    service = make_service()
    make_booking(customer, service, scheduled_at=when(days=1))
    middle = make_booking(customer, service, scheduled_at=when(days=5))
    make_booking(customer, service, scheduled_at=when(days=10))

    response = client.get(
        URL,
        params={
            "date_from": when(days=3).isoformat(),
            "date_to": when(days=7).isoformat(),
        },
        headers=customer_headers,
    )

    assert ids(response) == [middle.id]


def test_filter_by_service(client, customer, customer_headers, make_service, make_booking):
    first = make_service(name="First")
    second = make_service(name="Second")
    make_booking(customer, first)
    wanted = make_booking(customer, second)

    response = client.get(URL, params={"service_id": second.id}, headers=customer_headers)

    assert ids(response) == [wanted.id]


def test_inverted_date_range_is_rejected(client, customer_headers):
    response = client.get(
        URL,
        params={
            "date_from": when(days=5).isoformat(),
            "date_to": when(days=1).isoformat(),
        },
        headers=customer_headers,
    )

    assert response.status_code == 400
    assert error_code(response) == "invalid_date_range"


def test_invalid_status_filter_is_rejected(client, customer_headers):
    response = client.get(URL, params={"status": "SHIPPED"}, headers=customer_headers)

    assert response.status_code == 422


def test_pagination(client, customer, customer_headers, make_service, make_booking):
    service = make_service()
    for _ in range(5):
        make_booking(customer, service)

    response = client.get(URL, params={"page": 2, "page_size": 2}, headers=customer_headers)

    body = response.json()
    assert len(body["items"]) == 2
    assert body["total"] == 5
    assert body["pages"] == 3


def test_listing_does_not_issue_a_query_per_booking(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    service = make_service()
    make_booking(customer, service)
    client.get(URL, headers=customer_headers)
    one_booking = count_queries(lambda: client.get(URL, headers=customer_headers))

    for _ in range(5):
        make_booking(customer, service)
    six_bookings = count_queries(lambda: client.get(URL, headers=customer_headers))

    assert six_bookings == one_booking


def test_admin_cannot_use_the_customer_endpoints(client, admin_headers):
    assert client.get(URL, headers=admin_headers).status_code == 403


def test_listing_requires_authentication(client):
    assert client.get(URL).status_code == 401


# Detail


def test_customer_can_view_own_booking(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service(), notes="Side gate")

    response = client.get(f"{URL}/{booking.id}", headers=customer_headers)

    assert response.status_code == 200
    assert response.json()["notes"] == "Side gate"
    assert response.json()["service"]["id"] == booking.service_id


def test_other_customers_booking_looks_like_it_does_not_exist(
    client,
    other_customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(other_customer, make_service())

    response = client.get(f"{URL}/{booking.id}", headers=customer_headers)

    assert response.status_code == 404
    assert error_code(response) == "booking_not_found"


def test_unknown_booking_is_404(client, customer_headers):
    assert client.get(f"{URL}/999", headers=customer_headers).status_code == 404


# Cancel


def test_customer_can_cancel_pending_booking(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "CANCELLED"
    assert response.json()["can_cancel"] is False


def test_customer_can_cancel_confirmed_booking(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service(), status=S.CONFIRMED)

    response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert response.status_code == 200


def test_cancelling_twice_is_a_conflict(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())
    client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert response.status_code == 409
    assert error_code(response) == "invalid_status_transition"


def test_customer_cannot_cancel_once_work_has_started_or_finished(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    service = make_service()
    in_progress = make_booking(customer, service, status=S.IN_PROGRESS)
    completed = make_booking(customer, service, status=S.COMPLETED)

    for booking in (in_progress, completed):
        response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)
        assert response.status_code == 409
        assert error_code(response) == "invalid_status_transition"


def test_customer_cannot_cancel_inside_the_cancellation_window(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service(), scheduled_at=when(hours=1))

    response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert response.status_code == 409
    assert error_code(response) == "cancellation_window_closed"


def test_cannot_cancel_someone_elses_booking(
    client,
    other_customer,
    customer_headers,
    make_service,
    make_booking,
):
    booking = make_booking(other_customer, make_service())

    response = client.post(f"{URL}/{booking.id}/cancel", headers=customer_headers)

    assert response.status_code == 404


def test_can_cancel_flag_reflects_the_rules(
    client,
    customer,
    customer_headers,
    make_service,
    make_booking,
):
    service = make_service()
    cancellable = make_booking(customer, service, scheduled_at=when(days=2))
    too_soon = make_booking(customer, service, scheduled_at=when(hours=1))
    started = make_booking(customer, service, status=S.IN_PROGRESS)

    def can_cancel(booking) -> bool:
        return client.get(f"{URL}/{booking.id}", headers=customer_headers).json()["can_cancel"]

    assert can_cancel(cancellable) is True
    assert can_cancel(too_soon) is False
    assert can_cancel(started) is False
