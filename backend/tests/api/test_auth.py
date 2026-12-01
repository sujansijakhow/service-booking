from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.core.config import get_settings

API = "/api/v1/auth"
VALID_USER = {
    "email": "jane@example.com",
    "full_name": "Jane Doe",
    "password": "Password123",
}


def error_code(response) -> str:
    return response.json()["error"]["code"]


def login(client: TestClient, email: str = "customer@example.com") -> dict:
    response = client.post(f"{API}/login", json={"email": email, "password": "Password123"})
    assert response.status_code == 200, response.text
    return response.json()


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# Registration


def test_register_creates_customer(client):
    response = client.post(f"{API}/register", json=VALID_USER)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "jane@example.com"
    assert body["role"] == "CUSTOMER"
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_cannot_choose_admin_role(client):
    response = client.post(f"{API}/register", json={**VALID_USER, "role": "ADMIN"})

    assert response.status_code == 201
    assert response.json()["role"] == "CUSTOMER"


def test_register_duplicate_email_is_case_insensitive(client):
    client.post(f"{API}/register", json=VALID_USER)

    response = client.post(
        f"{API}/register",
        json={**VALID_USER, "email": "JANE@Example.com"},
    )

    assert response.status_code == 409
    assert error_code(response) == "email_taken"


def test_register_rejects_weak_password(client):
    response = client.post(f"{API}/register", json={**VALID_USER, "password": "onlyletters"})

    assert response.status_code == 422
    assert error_code(response) == "validation_error"
    assert response.json()["error"]["details"][0]["field"] == "password"


# Login


def test_login_returns_token_pair(client, make_user):
    make_user()

    body = login(client)

    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["expires_in"] == get_settings().access_token_expire_minutes * 60


def test_login_wrong_password_and_unknown_email_look_identical(client, make_user):
    make_user()

    wrong_password = client.post(
        f"{API}/login",
        json={"email": "customer@example.com", "password": "WrongPassword1"},
    )
    unknown_email = client.post(
        f"{API}/login",
        json={"email": "nobody@example.com", "password": "Password123"},
    )

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


def test_login_rejects_deactivated_user(client, make_user):
    make_user(is_active=False)

    response = client.post(
        f"{API}/login",
        json={"email": "customer@example.com", "password": "Password123"},
    )

    assert response.status_code == 403
    assert error_code(response) == "account_disabled"


# Profile and access tokens


def test_me_requires_authentication(client):
    response = client.get(f"{API}/me")

    assert response.status_code == 401
    assert error_code(response) == "not_authenticated"


def test_me_returns_profile(client, make_user):
    make_user()
    tokens = login(client)

    response = client.get(f"{API}/me", headers=bearer(tokens["access_token"]))

    assert response.status_code == 200
    assert response.json()["email"] == "customer@example.com"


def test_me_rejects_garbage_token(client):
    response = client.get(f"{API}/me", headers=bearer("not-a-real-token"))

    assert response.status_code == 401
    assert error_code(response) == "invalid_token"


def test_me_rejects_expired_token(client, make_user):
    user = make_user()
    settings = get_settings()
    now = datetime.now(UTC)
    expired = jwt.encode(
        {
            "sub": str(user.id),
            "role": "CUSTOMER",
            "type": "access",
            "iat": now - timedelta(minutes=30),
            "exp": now - timedelta(minutes=15),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    response = client.get(f"{API}/me", headers=bearer(expired))

    assert response.status_code == 401
    assert error_code(response) == "token_expired"


def test_deactivated_user_loses_access_immediately(client, make_user, db):
    user = make_user()
    tokens = login(client)

    user.is_active = False
    db.commit()

    response = client.get(f"{API}/me", headers=bearer(tokens["access_token"]))
    assert response.status_code == 401


# Refresh and logout


def test_refresh_rotates_tokens(client, make_user):
    make_user()
    first = login(client)

    response = client.post(f"{API}/refresh", json={"refresh_token": first["refresh_token"]})

    assert response.status_code == 200
    second = response.json()
    assert second["refresh_token"] != first["refresh_token"]
    me = client.get(f"{API}/me", headers=bearer(second["access_token"]))
    assert me.status_code == 200


def test_reusing_a_rotated_refresh_token_revokes_every_session(client, make_user):
    make_user()
    first = login(client)
    second = client.post(
        f"{API}/refresh",
        json={"refresh_token": first["refresh_token"]},
    ).json()

    reuse = client.post(f"{API}/refresh", json={"refresh_token": first["refresh_token"]})
    assert reuse.status_code == 401
    assert error_code(reuse) == "refresh_token_reused"

    legit_token_now_dead = client.post(
        f"{API}/refresh",
        json={"refresh_token": second["refresh_token"]},
    )
    assert legit_token_now_dead.status_code == 401


def test_refresh_rejects_unknown_token(client):
    response = client.post(f"{API}/refresh", json={"refresh_token": "made-up"})

    assert response.status_code == 401
    assert error_code(response) == "invalid_refresh_token"


def test_logout_revokes_refresh_token(client, make_user):
    make_user()
    tokens = login(client)

    logout = client.post(f"{API}/logout", json={"refresh_token": tokens["refresh_token"]})
    assert logout.status_code == 204

    refresh = client.post(f"{API}/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refresh.status_code == 401


def test_logout_with_unknown_token_is_idempotent(client):
    response = client.post(f"{API}/logout", json={"refresh_token": "made-up"})

    assert response.status_code == 204
