from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.enums import UserRole


def test_password_hash_roundtrip() -> None:
    hashed = hash_password("Password123")

    assert hashed != "Password123"
    assert verify_password("Password123", hashed)
    assert not verify_password("WrongPassword1", hashed)


def test_password_hashes_are_salted() -> None:
    assert hash_password("Password123") != hash_password("Password123")


def test_access_token_roundtrip() -> None:
    payload = decode_access_token(create_access_token(42, UserRole.ADMIN))

    assert payload["sub"] == "42"
    assert payload["role"] == "ADMIN"
    assert payload["type"] == "access"


def test_token_signed_with_another_key_is_rejected() -> None:
    now = datetime.now(UTC)
    forged = jwt.encode(
        {
            "sub": "1",
            "type": "access",
            "iat": now,
            "exp": now + timedelta(minutes=5),
        },
        "a-completely-different-secret-key-1234567890",
        algorithm="HS256",
    )

    with pytest.raises(UnauthorizedError) as exc_info:
        decode_access_token(forged)

    assert exc_info.value.code == "invalid_token"


def test_refresh_tokens_are_unique_and_hash_is_stable() -> None:
    first = generate_refresh_token()
    second = generate_refresh_token()

    assert first != second
    assert hash_token(first) == hash_token(first)
    assert len(hash_token(first)) == 64
