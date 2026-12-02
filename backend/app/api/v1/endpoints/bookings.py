from fastapi import APIRouter, status

from app.api.deps import (
    BookingFilterParams,
    CustomerUser,
    DbSession,
    IdPath,
    PaginationParams,
)
from app.models.booking import Booking
from app.schemas.booking import BookingCreate, BookingRead
from app.schemas.common import Page
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post("", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, user: CustomerUser, db: DbSession) -> Booking:
    return BookingService(db).create(user, payload)


@router.get("", response_model=Page[BookingRead])
def list_my_bookings(
    user: CustomerUser,
    db: DbSession,
    filters: BookingFilterParams,
    pagination: PaginationParams,
) -> Page[BookingRead]:
    return BookingService(db).list_for_customer(user, filters, pagination)


@router.get("/{booking_id}", response_model=BookingRead)
def get_my_booking(booking_id: IdPath, user: CustomerUser, db: DbSession) -> Booking:
    return BookingService(db).get_for_customer(user, booking_id)


@router.post("/{booking_id}/cancel", response_model=BookingRead)
def cancel_my_booking(booking_id: IdPath, user: CustomerUser, db: DbSession) -> Booking:
    return BookingService(db).cancel(user, booking_id)
