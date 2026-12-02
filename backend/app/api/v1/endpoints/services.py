from fastapi import APIRouter

from app.api.deps import DbSession, IdPath, PaginationParams, ServiceFilterParams
from app.models.service import Service
from app.schemas.common import Page
from app.schemas.service import ServiceRead
from app.services.catalog_service import CatalogService

router = APIRouter(prefix="/services", tags=["services"])


@router.get("", response_model=Page[ServiceRead])
def list_services(
    db: DbSession,
    filters: ServiceFilterParams,
    pagination: PaginationParams,
) -> Page[ServiceRead]:
    return CatalogService(db).list_public(filters, pagination)


@router.get("/categories", response_model=list[str])
def list_categories(db: DbSession) -> list[str]:
    return CatalogService(db).list_categories()


@router.get("/{service_id}", response_model=ServiceRead)
def get_service(service_id: IdPath, db: DbSession) -> Service:
    return CatalogService(db).get_public(service_id)
