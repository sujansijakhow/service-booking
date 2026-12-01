from typing import Any

from sqlalchemy.orm import Session

from app.models.service import Service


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
