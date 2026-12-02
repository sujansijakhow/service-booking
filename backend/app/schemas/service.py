from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ServiceSortField(StrEnum):
    NAME = "name"
    PRICE = "price"
    DURATION = "duration_minutes"
    CREATED_AT = "created_at"


class SortOrder(StrEnum):
    ASC = "asc"
    DESC = "desc"


@dataclass(frozen=True)
class ServiceFilters:
    search: str | None = None
    category: str | None = None
    min_price: Decimal | None = None
    max_price: Decimal | None = None
    is_available: bool | None = None
    is_active: bool | None = None
    sort_by: ServiceSortField = ServiceSortField.NAME
    order: SortOrder = SortOrder.ASC


class ServiceCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=150)
    description: str = Field(default="", max_length=2000)
    category: str = Field(min_length=2, max_length=80)
    price: Decimal = Field(ge=0, max_digits=10, decimal_places=2, allow_inf_nan=False)
    duration_minutes: int = Field(gt=0, le=1440)
    is_available: bool = True


class ServiceUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    price: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2,
        allow_inf_nan=False,
    )
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    is_available: bool | None = None
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_partial_update(self) -> "ServiceUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided")

        # Omitting a field is fine, but sending an explicit null would break NOT NULL columns
        null_fields = sorted(name for name in self.model_fields_set if getattr(self, name) is None)
        if null_fields:
            raise ValueError(f"These fields cannot be null: {', '.join(null_fields)}")

        return self


class ServiceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    category: str
    price: Decimal
    duration_minutes: int
    is_available: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime
