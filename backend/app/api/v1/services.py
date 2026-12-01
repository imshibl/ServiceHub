from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.session import get_db
from app.db.services.service_service import ServiceService
from app.schemas.common import PaginatedResponse
from app.schemas.service import ServiceCreate, ServiceResponse, ServiceUpdate

router = APIRouter(prefix="/services", tags=["Services"])


@router.get("", response_model=PaginatedResponse[ServiceResponse])
def list_services(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    search: str | None = None,
    active: bool = True,
    sort: str = Query(default="created", pattern="^(created|name|price_asc|price_desc)$"),
    db: Session = Depends(get_db),
) -> PaginatedResponse[ServiceResponse]:
    return ServiceService(db).list(page, page_size, search, active, sort)


@router.get("/{service_id}", response_model=ServiceResponse)
def get_service(service_id: UUID, db: Session = Depends(get_db)) -> ServiceResponse:
    return ServiceResponse.model_validate(ServiceService(db).get(service_id, active_only=True))


@router.post("", response_model=ServiceResponse, status_code=201)
def create_service(
    data: ServiceCreate,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> ServiceResponse:
    return ServiceResponse.model_validate(ServiceService(db).create(data))


@router.patch("/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: UUID,
    data: ServiceUpdate,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> ServiceResponse:
    return ServiceResponse.model_validate(ServiceService(db).update(service_id, data))


@router.delete("/{service_id}", response_model=ServiceResponse)
def deactivate_service(
    service_id: UUID,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> ServiceResponse:
    return ServiceResponse.model_validate(ServiceService(db).deactivate(service_id))
