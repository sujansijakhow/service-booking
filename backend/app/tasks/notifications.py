import logging

from app.core.email import EmailDeliveryError, get_email_backend
from app.db.session import SessionLocal
from app.repositories.booking import BookingRepository
from app.services.booking_emails import build_booking_email, is_known_event
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="notifications.send_booking_notification",
    autoretry_for=(EmailDeliveryError,),
    retry_backoff=True,
    retry_backoff_max=300,
    retry_jitter=True,
    max_retries=5,
)
def send_booking_notification(booking_id: int, event: str) -> None:
    if not is_known_event(event):
        logger.error("Unknown booking notification event %r", event)
        return

    with SessionLocal() as db:
        booking = BookingRepository(db).get_by_id(booking_id)
        if booking is None:
            logger.warning("Booking id=%s no longer exists, skipping notification", booking_id)
            return
        email = build_booking_email(booking, event)

    get_email_backend().send(email)
    logger.info("Sent %s notification for booking id=%s", event, booking_id)
