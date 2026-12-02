from dataclasses import replace
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import (
    BookingFilterParams,
    DbSession,
    IdPath,
    PaginationParams,
    require_roles,
)
from app.models.booking import Booking
from app.models.enums import UserRole
from app.schemas.booking import BookingAdminRead, BookingStatusUpdate
from app.schemas.common import Page
from app.services.booking_service import BookingService

router = APIRouter(
    prefix="/admin/bookings",
    tags=["admin: bookings"],
    dependencies=[Depends(require_roles(UserRole.ADMIN))],
)


@router.get("", response_model=Page[BookingAdminRead])
def list_bookings(
    db: DbSession,
    filters: BookingFilterParams,
    pagination: PaginationParams,
    user_id: Annotated[int | None, Query(ge=1, le=2_147_483_647)] = None,
) -> Page[BookingAdminRead]:
    return BookingService(db).list_all(replace(filters, user_id=user_id), pagination)


@router.get("/{booking_id}", response_model=BookingAdminRead)
def get_booking(booking_id: IdPath, db: DbSession) -> Booking:
    return BookingService(db).get_for_admin(booking_id)


@router.patch("/{booking_id}/status", response_model=BookingAdminRead)
def update_booking_status(
    booking_id: IdPath,
    payload: BookingStatusUpdate,
    db: DbSession,
) -> Booking:
    return BookingService(db).update_status(booking_id, payload.status)
