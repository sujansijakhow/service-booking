import pytest
from pydantic import ValidationError

from app.core.config import Settings

REAL_SECRET = "a-long-enough-secret-key-for-the-tests-1234"
EXAMPLE_SECRET = "change-me-to-a-long-random-string-at-least-32-chars"


def build(**overrides) -> Settings:
    values = {
        "database_url": "postgresql+psycopg://user:pass@localhost:5432/db",
        "jwt_secret_key": REAL_SECRET,
        "environment": "development",
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


@pytest.mark.parametrize(
    "url",
    [
        "postgres://user:pass@host:5432/db",
        "postgresql://user:pass@host:5432/db",
    ],
)
def test_plain_postgres_urls_use_the_psycopg_driver(url):
    settings = build(database_url=url)

    assert settings.database_url == "postgresql+psycopg://user:pass@host:5432/db"


def test_an_explicit_driver_is_left_alone():
    url = "postgresql+psycopg://user:pass@host:5432/db?sslmode=require"

    assert build(database_url=url).database_url == url


def test_production_refuses_the_example_secret():
    with pytest.raises(ValidationError, match="example value"):
        build(environment="production", jwt_secret_key=EXAMPLE_SECRET)


def test_production_accepts_a_real_secret():
    assert build(environment="production").environment == "production"


def test_development_accepts_the_example_secret():
    assert build(jwt_secret_key=EXAMPLE_SECRET).jwt_secret_key == EXAMPLE_SECRET
