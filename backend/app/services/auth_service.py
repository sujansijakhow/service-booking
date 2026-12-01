import logging
from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.user import User
from app.repositories.refresh_token import RefreshTokenRepository
from app.repositories.user import UserRepository
from app.schemas.auth import TokenPair
from app.schemas.user import UserCreate

logger = logging.getLogger(__name__)


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.settings = get_settings()
        self.users = UserRepository(db)
        self.refresh_tokens = RefreshTokenRepository(db)

    def register(self, payload: UserCreate) -> User:
        if self.users.get_by_email(payload.email):
            raise ConflictError("A user with this email already exists", code="email_taken")

        try:
            user = self.users.create(
                email=payload.email,
                full_name=payload.full_name,
                hashed_password=hash_password(payload.password),
            )
            self.db.commit()
        except IntegrityError as exc:
            # Two simultaneous registrations can both pass the check above
            self.db.rollback()
            raise ConflictError(
                "A user with this email already exists",
                code="email_taken",
            ) from exc

        self.db.refresh(user)
        logger.info("Registered user id=%s", user.id)
        return user

    def login(self, email: str, password: str) -> TokenPair:
        user = self.users.get_by_email(email)

        # Always run one hash verification so timing doesn't reveal which emails exist
        password_ok = verify_password(
            password,
            user.hashed_password if user else DUMMY_PASSWORD_HASH,
        )
        if user is None or not password_ok:
            logger.warning("Failed login attempt")
            raise UnauthorizedError(
                "Incorrect email or password",
                code="invalid_credentials",
            )

        if not user.is_active:
            raise ForbiddenError("This account has been deactivated", code="account_disabled")

        tokens = self._issue_tokens(user)
        self.db.commit()
        logger.info("User id=%s logged in", user.id)
        return tokens

    def _issue_tokens(self, user: User) -> TokenPair:
        raw_refresh_token = generate_refresh_token()
        expires_at = datetime.now(UTC) + timedelta(
            days=self.settings.refresh_token_expire_days,
        )
        self.refresh_tokens.create(
            user_id=user.id,
            token_hash=hash_token(raw_refresh_token),
            expires_at=expires_at,
        )
        return TokenPair(
            access_token=create_access_token(user.id, user.role),
            refresh_token=raw_refresh_token,
            expires_in=self.settings.access_token_expire_minutes * 60,
        )

    def refresh(self, raw_refresh_token: str) -> TokenPair:
        # Row lock stops two concurrent requests from spending the same token
        stored = self.refresh_tokens.get_by_hash(
            hash_token(raw_refresh_token),
            for_update=True,
        )
        if stored is None:
            raise UnauthorizedError(
                "Invalid refresh token",
                code="invalid_refresh_token",
            )

        if stored.revoked_at is not None:
            self.refresh_tokens.revoke_all_for_user(stored.user_id)
            self.db.commit()  # must persist before raising, or the rollback undoes it
            logger.warning("Refresh token reuse detected for user id=%s", stored.user_id)
            raise UnauthorizedError(
                "Refresh token has been revoked",
                code="refresh_token_reused",
            )

        if stored.expires_at <= datetime.now(UTC):
            raise UnauthorizedError(
                "Refresh token has expired",
                code="refresh_token_expired",
            )

        user = self.users.get_by_id(stored.user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError(
                "Invalid refresh token",
                code="invalid_refresh_token",
            )

        self.refresh_tokens.revoke(stored)
        tokens = self._issue_tokens(user)
        self.db.commit()
        return tokens

    def logout(self, raw_refresh_token: str) -> None:
        stored = self.refresh_tokens.get_by_hash(hash_token(raw_refresh_token))
        if stored is not None and stored.revoked_at is None:
            self.refresh_tokens.revoke(stored)
            self.db.commit()
