import hashlib
import json
import logging
from dataclasses import asdict, replace

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.cache import Cache
from app.core.exceptions import NotFoundError
from app.models.service import Service
from app.repositories.service import ServiceRepository
from app.schemas.common import Page, Pagination
from app.schemas.service import ServiceCreate, ServiceFilters, ServiceRead, ServiceUpdate

logger = logging.getLogger(__name__)

LIST_CACHE_NAMESPACE = "services:list"
LIST_CACHE_TTL_SECONDS = 300


class CatalogService:
    def __init__(self, db: Session, cache: Cache | None = None) -> None:
        self.db = db
        self.cache = cache or Cache()
        self.services = ServiceRepository(db)

    # Admin writes

    def create(self, payload: ServiceCreate) -> Service:
        service = self.services.create(**payload.model_dump())
        self.db.commit()
        self.db.refresh(service)
        self._invalidate_list_cache()
        logger.info("Created service id=%s", service.id)
        return service

    def update(self, service_id: int, payload: ServiceUpdate) -> Service:
        service = self._get_or_404(service_id)
        self.services.update(service, payload.model_dump(exclude_unset=True))
        self.db.commit()
        self.db.refresh(service)
        self._invalidate_list_cache()
        logger.info("Updated service id=%s", service.id)
        return service

    def deactivate(self, service_id: int) -> None:
        service = self._get_or_404(service_id)
        if service.is_active:
            self.services.update(service, {"is_active": False})
            self.db.commit()
            self._invalidate_list_cache()
            logger.info("Deactivated service id=%s", service.id)

    # Reads

    def get_for_admin(self, service_id: int) -> Service:
        return self._get_or_404(service_id)

    def get_public(self, service_id: int) -> Service:
        service = self._get_or_404(service_id)
        if not service.is_active:
            raise NotFoundError("Service not found", code="service_not_found")
        return service

    def list_admin(self, filters: ServiceFilters, pagination: Pagination) -> Page[ServiceRead]:
        return self._list(filters, pagination)

    def list_public(self, filters: ServiceFilters, pagination: Pagination) -> Page[ServiceRead]:
        filters = replace(filters, is_active=True)
        key = self._list_cache_key(filters, pagination)

        cached = self.cache.get(key)
        if cached is not None:
            try:
                return Page[ServiceRead].model_validate_json(cached)
            except ValidationError:
                logger.warning("Discarding unreadable cache entry key=%s", key)

        page = self._list(filters, pagination)
        self.cache.set(key, page.model_dump_json(), LIST_CACHE_TTL_SECONDS)
        return page

    def list_categories(self) -> list[str]:
        return self.services.list_categories()

    # Internals

    def _list(self, filters: ServiceFilters, pagination: Pagination) -> Page[ServiceRead]:
        rows, total = self.services.list(
            filters,
            offset=pagination.offset,
            limit=pagination.page_size,
        )
        return Page[ServiceRead].build(
            [ServiceRead.model_validate(row) for row in rows],
            total,
            pagination,
        )

    def _list_cache_key(self, filters: ServiceFilters, pagination: Pagination) -> str:
        params = json.dumps(
            {
                "filters": asdict(filters),
                "page": pagination.page,
                "page_size": pagination.page_size,
            },
            sort_keys=True,
            default=str,
        )
        digest = hashlib.sha256(params.encode()).hexdigest()[:32]
        version = self.cache.get_version(LIST_CACHE_NAMESPACE)
        return f"{LIST_CACHE_NAMESPACE}:v{version}:{digest}"

    def _get_or_404(self, service_id: int) -> Service:
        service = self.services.get_by_id(service_id)
        if service is None:
            raise NotFoundError("Service not found", code="service_not_found")
        return service

    def _invalidate_list_cache(self) -> None:
        
        self.cache.bump_version(LIST_CACHE_NAMESPACE)