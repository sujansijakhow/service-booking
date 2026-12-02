from __future__ import annotations

from typing import Any

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.models.service import Service
from app.schemas.common import SortOrder
from app.schemas.service import ServiceFilters, ServiceSortField

SORT_COLUMNS = {
    ServiceSortField.NAME: Service.name,
    ServiceSortField.PRICE: Service.price,
    ServiceSortField.DURATION: Service.duration_minutes,
    ServiceSortField.CREATED_AT: Service.created_at,
}


def _escape_like(value: str) -> str:
    # Without this a search for "%" or "_" would behave like a wildcard
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _apply_filters(statement: Select, filters: ServiceFilters) -> Select:
    if filters.search:
        pattern = f"%{_escape_like(filters.search)}%"
        statement = statement.where(
            or_(
                Service.name.ilike(pattern, escape="\\"),
                Service.description.ilike(pattern, escape="\\"),
            ),
        )
    if filters.category:
        statement = statement.where(func.lower(Service.category) == filters.category.lower())
    if filters.min_price is not None:
        statement = statement.where(Service.price >= filters.min_price)
    if filters.max_price is not None:
        statement = statement.where(Service.price <= filters.max_price)
    if filters.is_available is not None:
        statement = statement.where(Service.is_available.is_(filters.is_available))
    if filters.is_active is not None:
        statement = statement.where(Service.is_active.is_(filters.is_active))
    return statement


class ServiceRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, service_id: int) -> Service | None:
        return self.db.get(Service, service_id)

    def create(self, **fields: Any) -> Service:
        service = Service(**fields)
        self.db.add(service)
        self.db.flush()
        return service

    def update(self, service: Service, fields: dict[str, Any]) -> Service:
        for name, value in fields.items():
            setattr(service, name, value)
        self.db.flush()
        return service

    def list(
        self,
        filters: ServiceFilters,
        *,
        offset: int,
        limit: int,
    ) -> tuple[list[Service], int]:
        total = self.db.scalar(_apply_filters(select(func.count(Service.id)), filters)) or 0

        sort_column = SORT_COLUMNS[filters.sort_by]
        ordering = sort_column.asc() if filters.order == SortOrder.ASC else sort_column.desc()
        statement = (
            _apply_filters(select(Service), filters)
            .order_by(ordering, Service.id)
            .offset(offset)
            .limit(limit)
        )
        return list(self.db.scalars(statement).all()), total

    def list_categories(self) -> list[str]:
        statement = (
            select(Service.category)
            .where(Service.is_active.is_(True))
            .distinct()
            .order_by(Service.category)
        )
        return list(self.db.scalars(statement).all())
