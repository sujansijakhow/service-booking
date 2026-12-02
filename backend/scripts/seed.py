"""Seed demo data. Safe to run repeatedly: existing rows are left untouched.

python -m scripts.seed
"""

import logging
import os
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.logging import setup_logging
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.booking import Booking
from app.models.enums import BookingStatus, UserRole
from app.models.service import Service
from app.models.user import User

logger = logging.getLogger("seed")

ADMIN_EMAIL = os.environ.get("SEED_ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.environ.get("SEED_ADMIN_PASSWORD", "Admin12345")
CUSTOMER_EMAIL = "customer@example.com"
CUSTOMER_PASSWORD = os.environ.get("SEED_CUSTOMER_PASSWORD", "Customer12345")

USERS = [
    {
        "email": ADMIN_EMAIL,
        "full_name": "Admin User",
        "password": ADMIN_PASSWORD,
        "role": UserRole.ADMIN,
    },
    {
        "email": CUSTOMER_EMAIL,
        "full_name": "Demo Customer",
        "password": CUSTOMER_PASSWORD,
        "role": UserRole.CUSTOMER,
    },
    {
        "email": "customer2@example.com",
        "full_name": "Second Customer",
        "password": CUSTOMER_PASSWORD,
        "role": UserRole.CUSTOMER,
    },
]

SERVICES = [
    {
        "name": "Home Deep Cleaning",
        "category": "Cleaning",
        "price": "3500.00",
        "duration_minutes": 240,
        "description": "Top-to-bottom cleaning of every room, including kitchen and bathrooms.",
    },
    {
        "name": "Bathroom Cleaning",
        "category": "Cleaning",
        "price": "1200.00",
        "duration_minutes": 90,
        "description": "Descaling, disinfecting and polishing of tiles, fittings and floors.",
    },
    {
        "name": "Sofa & Carpet Shampooing",
        "category": "Cleaning",
        "price": "2200.00",
        "duration_minutes": 120,
        "description": "Machine shampooing and stain treatment for sofas and carpets.",
    },
    {
        "name": "Pipe Leak Repair",
        "category": "Plumbing",
        "price": "900.00",
        "duration_minutes": 60,
        "description": "Locate and fix leaking pipes, taps and joints.",
    },
    {
        "name": "Bathroom Fitting Installation",
        "category": "Plumbing",
        "price": "2500.00",
        "duration_minutes": 180,
        "description": "Installation of basins, toilets, showers and mixers.",
    },
    {
        "name": "Wiring & Switch Repair",
        "category": "Electrical",
        "price": "800.00",
        "duration_minutes": 60,
        "description": "Fix faulty switches, sockets and minor wiring problems.",
    },
    {
        "name": "Ceiling Fan Installation",
        "category": "Electrical",
        "price": "700.00",
        "duration_minutes": 45,
        "description": "Safe mounting and wiring of ceiling fans.",
    },
    {
        "name": "Room Painting",
        "category": "Painting",
        "price": "8000.00",
        "duration_minutes": 480,
        "description": "Interior painting for one room, with wall preparation included.",
    },
    {
        "name": "AC Service & Gas Refill",
        "category": "Appliance Repair",
        "price": "2800.00",
        "duration_minutes": 90,
        "description": "Full air conditioner service with a gas pressure check and refill.",
    },
    {
        "name": "Washing Machine Repair",
        "category": "Appliance Repair",
        "price": "1500.00",
        "duration_minutes": 75,
        "description": "Diagnosis and repair of front and top-load washing machines.",
    },
    {
        "name": "Haircut & Styling at Home",
        "category": "Beauty",
        "price": "1800.00",
        "duration_minutes": 60,
        "description": "A professional stylist comes to you with all the equipment.",
    },
    {
        "name": "Pest Control",
        "category": "Home Care",
        "price": "3200.00",
        "duration_minutes": 120,
        "description": "Treatment for cockroaches, ants, bed bugs and other household pests.",
    },
    {
        "name": "Garden Maintenance",
        "category": "Gardening",
        "price": "1600.00",
        "duration_minutes": 120,
        "description": "Lawn trimming, pruning and general garden tidying.",
    },
    {
        "name": "Water Tank Cleaning",
        "category": "Home Care",
        "price": "2000.00",
        "duration_minutes": 120,
        "description": "Currently fully booked. Shown so you can see an unavailable service.",
        "is_available": False,
    },
]

BOOKINGS = [
    ("Home Deep Cleaning", BookingStatus.PENDING, 3),
    ("AC Service & Gas Refill", BookingStatus.CONFIRMED, 5),
    ("Pipe Leak Repair", BookingStatus.IN_PROGRESS, 0),
    ("Room Painting", BookingStatus.COMPLETED, -7),
    ("Haircut & Styling at Home", BookingStatus.CANCELLED, -2),
]


def seed_users(db: Session) -> dict[str, User]:
    users: dict[str, User] = {}
    for spec in USERS:
        user = db.scalar(select(User).where(User.email == spec["email"]))
        if user is None:
            user = User(
                email=spec["email"],
                full_name=spec["full_name"],
                hashed_password=hash_password(spec["password"]),
                role=spec["role"],
            )
            db.add(user)
            logger.info("Created user %s", spec["email"])
        users[spec["email"]] = user
    db.flush()
    return users


def seed_services(db: Session) -> dict[str, Service]:
    services: dict[str, Service] = {}
    for spec in SERVICES:
        service = db.scalar(select(Service).where(Service.name == spec["name"]))
        if service is None:
            service = Service(**{**spec, "price": Decimal(spec["price"])})
            db.add(service)
            logger.info("Created service %s", spec["name"])
        services[spec["name"]] = service
    db.flush()
    return services


def seed_bookings(db: Session, customer: User, services: dict[str, Service]) -> None:
    already_has_bookings = db.scalar(
        select(func.count(Booking.id)).where(Booking.user_id == customer.id),
    )
    if already_has_bookings:
        return

    now = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
    for service_name, status, days in BOOKINGS:
        service = services[service_name]
        db.add(
            Booking(
                user_id=customer.id,
                service_id=service.id,
                scheduled_at=now + timedelta(days=days),
                status=status,
                contact_phone="+977 9812345678",
                address="Baneshwor, Kathmandu",
                notes=None,
                total_price=service.price,
            ),
        )
    logger.info("Created %s demo bookings", len(BOOKINGS))


def seed_all(db: Session) -> None:
    users = seed_users(db)
    services = seed_services(db)
    seed_bookings(db, users[CUSTOMER_EMAIL], services)
    db.commit()


def main() -> None:
    setup_logging()
    with SessionLocal() as db:
        seed_all(db)

    if os.environ.get("ENVIRONMENT", "development").lower() == "production":
        print("Demo data seeded")
    else:
        print("\nDemo accounts")
        print(f"  admin     {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
        print(f"  customer  {CUSTOMER_EMAIL} / {CUSTOMER_PASSWORD}")


if __name__ == "__main__":
    main()
