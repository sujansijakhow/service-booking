from datetime import UTC, datetime, timedelta

import pytest

from app.core.exceptions import ConflictError
from app.models.enums import BookingStatus as S
from app.services.booking_rules import (
    CUSTOMER_CANCELLATION_CUTOFF,
    available_transitions,
    can_customer_cancel,
    can_transition,
    ensure_customer_can_cancel,
    ensure_transition,
)

NOW = datetime(2030, 1, 1, 12, 0, tzinfo=UTC)

VALID_TRANSITIONS = {
    (S.PENDING, S.CONFIRMED),
    (S.PENDING, S.CANCELLED),
    (S.CONFIRMED, S.IN_PROGRESS),
    (S.CONFIRMED, S.CANCELLED),
    (S.IN_PROGRESS, S.COMPLETED),
}


@pytest.mark.parametrize(
    ("current", "target"),
    [(current, target) for current in S for target in S],
)
def test_every_transition_pair(current, target):
    assert can_transition(current, target) is ((current, target) in VALID_TRANSITIONS)


@pytest.mark.parametrize("terminal", [S.COMPLETED, S.CANCELLED])
def test_terminal_states_cannot_be_reopened(terminal):
    assert available_transitions(terminal) == []


def test_available_transitions_follow_enum_order():
    assert available_transitions(S.PENDING) == [S.CONFIRMED, S.CANCELLED]
    assert available_transitions(S.CONFIRMED) == [S.IN_PROGRESS, S.CANCELLED]


def test_invalid_transition_error_explains_what_is_allowed():
    with pytest.raises(ConflictError) as exc_info:
        ensure_transition(S.PENDING, S.COMPLETED)

    error = exc_info.value
    assert error.code == "invalid_status_transition"
    assert error.details == {
        "from": "PENDING",
        "to": "COMPLETED",
        "allowed": ["CONFIRMED", "CANCELLED"],
    }


def test_valid_transition_does_not_raise():
    ensure_transition(S.CONFIRMED, S.IN_PROGRESS)


@pytest.mark.parametrize("status", [S.PENDING, S.CONFIRMED])
def test_customer_can_cancel_active_bookings_outside_the_window(status):
    scheduled_at = NOW + timedelta(days=1)

    assert can_customer_cancel(status, scheduled_at, NOW)
    ensure_customer_can_cancel(status, scheduled_at, NOW)


def test_cancelling_exactly_at_the_cutoff_is_still_allowed():
    scheduled_at = NOW + CUSTOMER_CANCELLATION_CUTOFF

    assert can_customer_cancel(S.PENDING, scheduled_at, NOW)


def test_cancelling_inside_the_window_is_blocked():
    scheduled_at = NOW + CUSTOMER_CANCELLATION_CUTOFF - timedelta(minutes=1)

    with pytest.raises(ConflictError) as exc_info:
        ensure_customer_can_cancel(S.PENDING, scheduled_at, NOW)

    assert exc_info.value.code == "cancellation_window_closed"
    assert not can_customer_cancel(S.PENDING, scheduled_at, NOW)


@pytest.mark.parametrize("status", [S.IN_PROGRESS, S.COMPLETED, S.CANCELLED])
def test_customer_cannot_cancel_after_work_has_started_or_ended(status):
    scheduled_at = NOW + timedelta(days=5)

    with pytest.raises(ConflictError) as exc_info:
        ensure_customer_can_cancel(status, scheduled_at, NOW)

    assert exc_info.value.code == "invalid_status_transition"
