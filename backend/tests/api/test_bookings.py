from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.enums import BookingStatus
from app.models.service import Service

API = "/api/v1/bookings"
ADMIN_API = "/api/v1/admin/services"


def booking_payload(service: Service, scheduled_at: datetime) -> dict[str, object]:
    return {
        "service_id": service.id,
        "scheduled_at": scheduled_at.isoformat(),
        "contact_phone": "+977 9812345678",
        "address": "123 Test Street",
        "notes": "  ",
    }


def test_customer_booking_snapshots_price_and_returns_service_summary(
    client: TestClient,
    db: Session,
    make_service,
    customer_headers,
    admin_headers,
) -> None:
    service = make_service(price="49.99")
    scheduled_at = datetime.now(UTC) + timedelta(days=2)

    response = client.post(
        API,
        json=booking_payload(service, scheduled_at),
        headers=customer_headers,
    )

    assert response.status_code == 201, response.text
    booking = response.json()
    assert booking["total_price"] == "49.99"
    assert booking["notes"] is None
    assert booking["can_cancel"] is True
    assert booking["service"] == {
        "id": service.id,
        "name": service.name,
        "category": service.category,
        "duration_minutes": service.duration_minutes,
    }

    updated = client.patch(
        f"{ADMIN_API}/{service.id}",
        json={"price": "75.00"},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    stored_booking = db.get(Booking, booking["id"])
    assert stored_booking is not None
    assert stored_booking.total_price == Decimal("49.99")


def test_duplicate_active_booking_returns_conflict(
    client: TestClient,
    make_service,
    customer_headers,
) -> None:
    service = make_service()
    payload = booking_payload(service, datetime.now(UTC) + timedelta(days=2))

    first = client.post(API, json=payload, headers=customer_headers)
    duplicate = client.post(API, json=payload, headers=customer_headers)

    assert first.status_code == 201
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "duplicate_booking"


def test_cancelled_booking_releases_its_unique_slot(
    client: TestClient,
    db: Session,
    make_service,
    customer_headers,
) -> None:
    service = make_service()
    payload = booking_payload(service, datetime.now(UTC) + timedelta(days=2))
    first = client.post(API, json=payload, headers=customer_headers)
    assert first.status_code == 201, first.text

    booking = db.get(Booking, first.json()["id"])
    assert booking is not None
    booking.status = BookingStatus.CANCELLED
    db.commit()

    replacement = client.post(API, json=payload, headers=customer_headers)
    assert replacement.status_code == 201, replacement.text


def test_invalid_schedule_returns_field_detail(
    client: TestClient,
    make_service,
    customer_headers,
) -> None:
    service = make_service()
    payload = booking_payload(service, datetime.now(UTC) + timedelta(minutes=30))

    response = client.post(API, json=payload, headers=customer_headers)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_schedule"
    assert response.json()["error"]["details"][0]["field"] == "scheduled_at"


def test_unavailable_service_cannot_be_booked(
    client: TestClient,
    make_service,
    customer_headers,
) -> None:
    service = make_service(is_available=False)
    payload = booking_payload(service, datetime.now(UTC) + timedelta(days=2))

    response = client.post(API, json=payload, headers=customer_headers)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "service_unavailable"
