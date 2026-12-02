import logging
from typing import Any

from celery import Task

from app.tasks.notifications import send_booking_notification

logger = logging.getLogger(__name__)


def enqueue(task: Task, *args: Any) -> None:
    """Publish a task without ever raising, so a broker outage cannot fail a request."""
    try:
        task.apply_async(args=args, retry=False)
    except Exception:
        logger.exception("Could not enqueue task %s", task.name)


def notify_booking_event(booking_id: int, event: str) -> None:
    enqueue(send_booking_notification, booking_id, event)
