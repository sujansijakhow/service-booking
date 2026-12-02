from dataclasses import replace
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    DbSession,
    IdPath,
    PaginationParams,
    ServiceFilterParams,
    require_roles,
)
from app.models.enums import UserRole
from app.models.service import Service
from app.schemas.common import Page
from app.schemas.service import ServiceCreate, ServiceRead, ServiceUpdate
from app.services.catalog_service import CatalogService

router = APIRouter(
    prefix="/admin/services",
    tags=["admin: services"],
    dependencies=[Depends(require_roles(UserRole.ADMIN))],
)


@router.post("", response_model=ServiceRead, status_code=status.HTTP_201_CREATED)
def create_service(payload: ServiceCreate, db: DbSession) -> Service:
    return CatalogService(db).create(payload)


@router.get("", response_model=Page[ServiceRead])
def list_services(
    db: DbSession,
    filters: ServiceFilterParams,
    pagination: PaginationParams,
    is_active: Annotated[bool | None, Query()] = None,
) -> Page[ServiceRead]:
    return CatalogService(db).list_admin(replace(filters, is_active=is_active), pagination)


@router.get("/{service_id}", response_model=ServiceRead)
def get_service(service_id: IdPath, db: DbSession) -> Service:
    return CatalogService(db).get_for_admin(service_id)


@router.patch("/{service_id}", response_model=ServiceRead)
def update_service(service_id: IdPath, payload: ServiceUpdate, db: DbSession) -> Service:
    return CatalogService(db).update(service_id, payload)


@router.delete("/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_service(service_id: IdPath, db: DbSession) -> None:
    CatalogService(db).deactivate(service_id)
