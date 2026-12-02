import re
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, computed_field, field_validator

from app.models.enums import BookingStatus
from app.schemas.common import SortOrder
from app.schemas.user import UserSummary
from app.services.booking_rules import available_transitions, can_customer_cancel

PHONE_PATTERN = re.compile(r"^\+?[0-9][0-9 \-]{5,17}[0-9]$")


class BookingSortField(StrEnum):
    SCHEDULED_AT = "scheduled_at"
    CREATED_AT = "created_at"
    TOTAL_PRICE = "total_price"


@dataclass(frozen=True)
class BookingFilters:
    status: BookingStatus | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    service_id: int | None = None
    user_id: int | None = None
    sort_by: BookingSortField = BookingSortField.SCHEDULED_AT
    order: SortOrder = SortOrder.DESC


class BookingCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    service_id: int = Field(ge=1, le=2_147_483_647)
    scheduled_at: AwareDatetime
    contact_phone: str
    address: str = Field(min_length=5, max_length=255)
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("contact_phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        if not PHONE_PATTERN.fullmatch(value):
            raise ValueError("Enter a valid phone number, for example +977 9812345678")
        return value

    @field_validator("notes")
    @classmethod
    def blank_notes_become_none(cls, value: str | None) -> str | None:
        return value or None


class ServiceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    duration_minutes: int


class BookingBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    service_id: int
    scheduled_at: datetime
    status: BookingStatus
    contact_phone: str
    address: str
    notes: str | None
    total_price: Decimal
    created_at: datetime
    updated_at: datetime


class BookingRead(BookingBase):
    service: ServiceSummary

    @computed_field
    @property
    def can_cancel(self) -> bool:
        return can_customer_cancel(self.status, self.scheduled_at, datetime.now(UTC))


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingAdminRead(BookingBase):
    service: ServiceSummary
    user: UserSummary

    @computed_field
    @property
    def allowed_transitions(self) -> list[BookingStatus]:
        return available_transitions(self.status)
