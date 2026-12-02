import itertools
import os
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import pytest

# Must be set before the app is imported, because settings are read at import time
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/servicebook_test",
)
os.environ["JWT_SECRET_KEY"] = "test-secret-key-that-is-at-least-32-chars"
os.environ["ENVIRONMENT"] = "test"
os.environ["DEBUG"] = "false"
os.environ["REDIS_URL"] = os.environ.get("TEST_REDIS_URL", "redis://localhost:6379/15")

import redis
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.cache import get_redis_client
from app.core.security import hash_password
from app.db.session import SessionLocal, engine
from app.main import app
from app.models.booking import Booking
from app.models.enums import BookingStatus, UserRole
from app.models.service import Service
from app.models.user import User

BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_PASSWORD = "Password123"


def _flush_redis() -> None:
    try:
        get_redis_client().flushdb()
    except redis.RedisError:
        pass  # Cache tests fail if Redis is needed but unavailable


@pytest.fixture(scope="session", autouse=True)
def _prepare_database() -> Iterator[None]:
    assert engine.url.database.endswith("_test"), (
        "Refusing to run tests against a database that is not named *_test"
    )
    assert get_redis_client().connection_pool.connection_kwargs.get("db", 0) != 0, (
        "Refusing to flush Redis database 0"
    )

    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    config.attributes["configure_logger"] = False

    command.downgrade(config, "base")
    command.upgrade(config, "head")
    _flush_redis()
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def _clean_tables() -> Iterator[None]:
    yield
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE TABLE bookings, services, refresh_tokens, users RESTART IDENTITY CASCADE",
            ),
        )
    _flush_redis()


@pytest.fixture
def db(_clean_tables: None) -> Iterator[Session]:
    # Depends on _clean_tables so the session closes before tables are truncated
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def make_user(db: Session) -> Callable[..., User]:
    def _make_user(
        email: str = "customer@example.com",
        password: str = DEFAULT_PASSWORD,
        role: UserRole = UserRole.CUSTOMER,
        full_name: str = "Test User",
        is_active: bool = True,
    ) -> User:
        user = User(
            email=email,
            full_name=full_name,
            hashed_password=hash_password(password),
            role=role,
            is_active=is_active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return _make_user


@pytest.fixture
def auth_headers(client: TestClient) -> Callable[..., dict[str, str]]:
    def _auth_headers(email: str, password: str = DEFAULT_PASSWORD) -> dict[str, str]:
        response = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": password},
        )
        assert response.status_code == 200, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return _auth_headers


@pytest.fixture
def make_service(db: Session) -> Callable[..., Service]:
    def _make_service(
        name: str = "Home Cleaning",
        category: str = "Cleaning",
        price: str = "50.00",
        duration_minutes: int = 60,
        description: str = "",
        is_available: bool = True,
        is_active: bool = True,
    ) -> Service:
        service = Service(
            name=name,
            category=category,
            price=Decimal(price),
            duration_minutes=duration_minutes,
            description=description,
            is_available=is_available,
            is_active=is_active,
        )
        db.add(service)
        db.commit()
        db.refresh(service)
        return service

    return _make_service


@pytest.fixture
def admin_headers(
    make_user: Callable[..., User],
    auth_headers: Callable[..., dict[str, str]],
) -> dict[str, str]:
    make_user(email="admin@example.com", role=UserRole.ADMIN, full_name="Admin")
    return auth_headers("admin@example.com")


@pytest.fixture
def customer(make_user: Callable[..., User]) -> User:
    return make_user(email="customer@example.com", full_name="Test Customer")


@pytest.fixture
def customer_headers(
    customer: User,
    auth_headers: Callable[..., dict[str, str]],
) -> dict[str, str]:
    return auth_headers(customer.email)


@pytest.fixture
def other_customer(make_user: Callable[..., User]) -> User:
    return make_user(email="other@example.com", full_name="Other Customer")


@pytest.fixture
def other_headers(
    other_customer: User,
    auth_headers: Callable[..., dict[str, str]],
) -> dict[str, str]:
    return auth_headers(other_customer.email)


@pytest.fixture
def make_booking(db: Session) -> Callable[..., Booking]:
    slots = itertools.count(1)

    def _make_booking(
        user: User,
        service: Service,
        *,
        status: BookingStatus = BookingStatus.PENDING,
        scheduled_at: datetime | None = None,
        contact_phone: str = "+977 9812345678",
        address: str = "Baneshwor, Kathmandu",
        notes: str | None = None,
    ) -> Booking:
        booking = Booking(
            user_id=user.id,
            service_id=service.id,
            # A distinct default time per booking, so the unique slot index never collides
            scheduled_at=scheduled_at or datetime.now(UTC) + timedelta(days=3, hours=next(slots)),
            status=status,
            contact_phone=contact_phone,
            address=address,
            notes=notes,
            total_price=service.price,
        )
        db.add(booking)
        db.commit()
        db.refresh(booking)
        return booking

    return _make_booking


@pytest.fixture(autouse=True)
def notifications(monkeypatch: pytest.MonkeyPatch) -> list[tuple[int, str]]:
    published: list[tuple[int, str]] = []
    monkeypatch.setattr(
        "app.services.booking_service.notify_booking_event",
        lambda booking_id, event: published.append((booking_id, event)),
    )
    return published
