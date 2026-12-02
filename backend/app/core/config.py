from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Service Booking API"
    environment: str = "development"
    debug: bool = False

    database_url: str
    redis_url: str = "redis://localhost:6379/0"

    jwt_secret_key: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    cors_origins: list[str] = ["http://localhost:3000"]

    celery_broker_url: str = "redis://localhost:6379/1"

    email_backend: Literal["console", "smtp"] = "console"
    email_from: str = "Service Booking <no-reply@servicebook.local>"
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_use_tls: bool = False

    frontend_url: str = "http://localhost:3000"
    display_timezone: str = "Asia/Kathmandu"

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: str) -> str:
        # Hosting providers hand out plain postgres:// or postgresql:// URLs, but the
        # installed driver is psycopg 3.
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return f"postgresql+psycopg://{value.removeprefix(prefix)}"
        return value

    @model_validator(mode="after")
    def reject_example_secret_in_production(self) -> "Settings":
        if self.environment == "production" and "change-me" in self.jwt_secret_key.lower():
            raise ValueError("JWT_SECRET_KEY still has the example value")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
