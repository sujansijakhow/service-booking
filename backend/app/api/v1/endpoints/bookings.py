from fastapi import APIRouter, status

from app.api.deps import CustomerUser, DbSession
from app.models.booking import Booking
from app.schemas.booking import BookingCreate, BookingRead
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.post("", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, user: CustomerUser, db: DbSession) -> Booking:
    return BookingService(db).create(user, payload)
