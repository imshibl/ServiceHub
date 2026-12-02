from datetime import date
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Query
from sqlalchemy.orm import Session

from app.core.booking_events import booking_event_manager
from app.core.dependencies import require_admin
from app.db.models.booking import BookingStatus
from app.db.repositories.booking_repository import BookingRepository
from app.db.repositories.user_repository import UserRepository
from app.db.session import get_db
from app.db.services.booking_service import BookingService
from app.schemas.auth import UserResponse
from app.schemas.booking import AdminBookingResponse, BookingStatusUpdate
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard")
def dashboard(_admin=Depends(require_admin), db: Session = Depends(get_db)) -> dict[str, int]:
    return BookingRepository(db).dashboard_counts()


@router.get("/bookings", response_model=PaginatedResponse[AdminBookingResponse])
def all_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    status: BookingStatus | None = None,
    date: date | None = None,
    customer_id: UUID | None = None,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedResponse[AdminBookingResponse]:
    result = BookingService(db).list_admin(page, page_size, status, date, customer_id)
    return PaginatedResponse(
        items=[AdminBookingResponse.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        pages=result.pages,
    )


@router.patch("/bookings/{booking_id}/status", response_model=AdminBookingResponse)
def update_booking_status(
    booking_id: UUID,
    data: BookingStatusUpdate,
    background_tasks: BackgroundTasks,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminBookingResponse:
    booking = BookingService(db).update_status(booking_id, data.status)
    background_tasks.add_task(
        booking_event_manager.notify_status_change,
        booking.user_id,
        booking.id,
        booking.status.value,
        booking.updated_at.isoformat(),
    )
    return AdminBookingResponse.model_validate(booking)


@router.get("/users", response_model=PaginatedResponse[UserResponse])
def users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    search: str | None = None,
    _admin=Depends(require_admin),
    db: Session = Depends(get_db),
) -> PaginatedResponse[UserResponse]:
    items, total = UserRepository(db).list_customers(page, page_size, search)
    return PaginatedResponse(
        items=[UserResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )
