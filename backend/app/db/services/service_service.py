from uuid import UUID

from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.db.models.service import Service
from app.db.repositories.service_repository import ServiceRepository
from app.schemas.common import PaginatedResponse
from app.schemas.service import ServiceCreate, ServiceResponse, ServiceUpdate


class ServiceService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = ServiceRepository(db)

    def list(
        self, page: int, page_size: int, search: str | None, active_only: bool, sort: str
    ) -> PaginatedResponse[ServiceResponse]:
        items, total = self.repository.list(page, page_size, search, active_only, sort)
        pages = (total + page_size - 1) // page_size
        return PaginatedResponse(
            items=[ServiceResponse.model_validate(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
            pages=pages,
        )

    def get(self, service_id: UUID, active_only: bool = False) -> Service:
        service = self.repository.get_by_id(service_id)
        if service is None or (active_only and not service.is_active):
            raise AppException(404, "NOT_FOUND", "Service not found")
        return service

    def create(self, data: ServiceCreate) -> Service:
        service = Service(**data.model_dump())
        self.repository.add(service)
        self.db.commit()
        self.db.refresh(service)
        return service

    def update(self, service_id: UUID, data: ServiceUpdate) -> Service:
        service = self.get(service_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(service, field, value)
        self.db.commit()
        self.db.refresh(service)
        return service

    def deactivate(self, service_id: UUID) -> Service:
        service = self.get(service_id)
        service.is_active = False
        self.db.commit()
        self.db.refresh(service)
        return service
