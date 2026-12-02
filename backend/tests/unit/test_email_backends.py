import logging
import smtplib

import pytest

from app.core.email import (
    ConsoleEmailBackend,
    EmailDeliveryError,
    OutgoingEmail,
    SmtpEmailBackend,
)

EMAIL = OutgoingEmail(to="customer@example.com", subject="Booking #1 confirmed", body="Hello")


class FakeSMTP:
    instances: list["FakeSMTP"] = []
    error: Exception | None = None

    def __init__(self, host, port, timeout):
        if FakeSMTP.error:
            raise FakeSMTP.error
        self.host = host
        self.port = port
        self.calls: list = []
        FakeSMTP.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *exc_info):
        return False

    def starttls(self):
        self.calls.append("starttls")

    def login(self, username, password):
        self.calls.append(("login", username, password))

    def send_message(self, message):
        self.calls.append(("send", message))


@pytest.fixture(autouse=True)
def fake_smtp(monkeypatch):
    FakeSMTP.instances = []
    FakeSMTP.error = None
    monkeypatch.setattr("app.core.email.smtplib.SMTP", FakeSMTP)
    return FakeSMTP


def test_smtp_backend_sends_a_well_formed_message(fake_smtp):
    backend = SmtpEmailBackend(
        host="mail.test",
        port=2525,
        sender="Service Booking <no-reply@servicebook.local>",
        username="user",
        password="secret",
        use_tls=True,
    )

    backend.send(EMAIL)

    smtp = fake_smtp.instances[0]
    assert (smtp.host, smtp.port) == ("mail.test", 2525)
    assert smtp.calls[:2] == ["starttls", ("login", "user", "secret")]
    message = smtp.calls[2][1]
    assert message["From"] == "Service Booking <no-reply@servicebook.local>"
    assert message["To"] == "customer@example.com"
    assert message["Subject"] == "Booking #1 confirmed"
    assert message.get_content().strip() == "Hello"


@pytest.mark.parametrize(
    "error",
    [ConnectionRefusedError("refused"), smtplib.SMTPException("rejected")],
)
def test_smtp_failures_become_delivery_errors(fake_smtp, error):
    fake_smtp.error = error

    with pytest.raises(EmailDeliveryError):
        SmtpEmailBackend(host="x", port=1, sender="a@b.c").send(EMAIL)


def test_console_backend_logs_instead_of_sending(caplog):
    with caplog.at_level(logging.INFO, logger="app.core.email"):
        ConsoleEmailBackend().send(EMAIL)

    assert "customer@example.com" in caplog.text
