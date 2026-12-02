from sqlalchemy import func, select

from app.models.booking import Booking
from app.models.service import Service
from app.models.user import User
from scripts.seed import (
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
    BOOKINGS,
    CUSTOMER_EMAIL,
    CUSTOMER_PASSWORD,
    SERVICES,
    USERS,
    seed_all,
)


def counts(db) -> tuple[int, int, int]:
    return tuple(
        db.scalar(select(func.count()).select_from(model)) for model in (User, Service, Booking)
    )


def test_seeding_creates_the_demo_data(db):
    seed_all(db)

    assert counts(db) == (len(USERS), len(SERVICES), len(BOOKINGS))


def test_seeding_twice_changes_nothing(db):
    seed_all(db)
    first = counts(db)

    seed_all(db)

    assert counts(db) == first


def test_the_documented_demo_credentials_work(client, db):
    seed_all(db)

    for email, password, role in (
        (ADMIN_EMAIL, ADMIN_PASSWORD, "ADMIN"),
        (CUSTOMER_EMAIL, CUSTOMER_PASSWORD, "CUSTOMER"),
    ):
        login = client.post("/api/v1/auth/login", json={"email": email, "password": password})
        assert login.status_code == 200
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        assert client.get("/api/v1/auth/me", headers=headers).json()["role"] == role
