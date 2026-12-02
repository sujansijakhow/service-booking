from app.tasks.dispatch import notify_booking_event
from app.tasks.notifications import send_booking_notification


def test_publishes_the_booking_id_and_event(monkeypatch):
    calls = []
    monkeypatch.setattr(
        send_booking_notification,
        "apply_async",
        lambda **kwargs: calls.append(kwargs),
    )

    notify_booking_event(7, "CONFIRMED")

    assert calls == [{"args": (7, "CONFIRMED"), "retry": False}]


def test_a_broker_outage_never_raises(monkeypatch):
    def broker_down(**kwargs):
        raise ConnectionError("broker is down")

    monkeypatch.setattr(send_booking_notification, "apply_async", broker_down)

    notify_booking_event(1, "CREATED")
