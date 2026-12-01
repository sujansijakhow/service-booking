import logging

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError
from app.core.security import hash_password
from app.models.user import User
from app.repositories.user import UserRepository
from app.schemas.user import UserCreate

logger = logging.getLogger(__name__)


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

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