import logging

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.service import Service
from app.repositories.service import ServiceRepository
from app.schemas.service import ServiceCreate, ServiceUpdate

logger = logging.getLogger(__name__)


class CatalogService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.services = ServiceRepository(db)

    def create(self, payload: ServiceCreate) -> Service:
        service = self.services.create(**payload.model_dump())
        self.db.commit()
        self.db.refresh(service)
        logger.info("Created service id=%s", service.id)
        return service

    def get_for_admin(self, service_id: int) -> Service:
        return self._get_or_404(service_id)

    def update(self, service_id: int, payload: ServiceUpdate) -> Service:
        service = self._get_or_404(service_id)
        self.services.update(service, payload.model_dump(exclude_unset=True))
        self.db.commit()
        self.db.refresh(service)
        logger.info("Updated service id=%s", service.id)
        return service

    def deactivate(self, service_id: int) -> None:
        service = self._get_or_404(service_id)
        if service.is_active:
            self.services.update(service, {"is_active": False})
            self.db.commit()
            logger.info("Deactivated service id=%s", service.id)

    def _get_or_404(self, service_id: int) -> Service:
        service = self.services.get_by_id(service_id)
        if service is None:
            raise NotFoundError("Service not found", code="service_not_found")
        return service
