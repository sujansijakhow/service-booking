import pytest

from app.core.email import EmailDeliveryError
from app.tasks.notifications import send_booking_notification


class RecordingBackend:
    def __init__(self) -> None:
        self.sent = []

    def send(self, email) -> None:
        self.sent.append(email)


class FailingBackend:
    def send(self, email) -> None:
        raise EmailDeliveryError("smtp is down")


@pytest.fixture
def backend(monkeypatch):
    recorder = RecordingBackend()
    monkeypatch.setattr("app.tasks.notifications.get_email_backend", lambda: recorder)
    return recorder


def test_task_emails_the_customer(backend, customer, make_service, make_booking):
    booking = make_booking(customer, make_service())

    send_booking_notification.run(booking.id, "CONFIRMED")

    assert len(backend.sent) == 1
    assert backend.sent[0].to == "customer@example.com"
    assert backend.sent[0].subject == f"Booking #{booking.id} confirmed"


def test_task_skips_a_booking_that_no_longer_exists(backend):
    send_booking_notification.run(999, "CONFIRMED")

    assert backend.sent == []


def test_task_ignores_unknown_events_instead_of_retrying(
    backend,
    customer,
    make_service,
    make_booking,
):
    booking = make_booking(customer, make_service())

    send_booking_notification.run(booking.id, "SHIPPED")

    assert backend.sent == []


def test_delivery_failures_propagate_so_celery_can_retry(
    monkeypatch,
    customer,
    make_service,
    make_booking,
):
    monkeypatch.setattr("app.tasks.notifications.get_email_backend", FailingBackend)
    booking = make_booking(customer, make_service())

    with pytest.raises(EmailDeliveryError):
        send_booking_notification.run(booking.id, "CONFIRMED")


def test_retry_policy_is_configured():
    assert send_booking_notification.autoretry_for == (EmailDeliveryError,)
    assert send_booking_notification.max_retries == 5
    assert send_booking_notification.retry_backoff is True
