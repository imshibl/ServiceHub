from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Query
from sqlalchemy.orm import Session

from app.core.booking_events import booking_event_manager
from app.core.dependencies import get_current_user
from app.db.models.booking import BookingStatus
from app.db.session import get_db
from app.db.services.booking_service import BookingService
from app.schemas.booking import BookingCreate, BookingResponse
from app.schemas.common import PaginatedResponse

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("", response_model=BookingResponse, status_code=201)
def create_booking(
    data: BookingCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    return BookingResponse.model_validate(BookingService(db).create(current_user, data))


@router.get("/me", response_model=PaginatedResponse[BookingResponse])
def my_bookings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    status: BookingStatus | None = None,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedResponse[BookingResponse]:
    result = BookingService(db).list_for_user(current_user, page, page_size, status)
    return PaginatedResponse(
        items=[BookingResponse.model_validate(item) for item in result.items],
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        pages=result.pages,
    )


@router.get("/{booking_id}", response_model=BookingResponse)
def get_booking(
    booking_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    return BookingResponse.model_validate(BookingService(db).get_for_user(booking_id, current_user))


@router.patch("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: UUID,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BookingResponse:
    booking = BookingService(db).cancel_for_user(booking_id, current_user)
    background_tasks.add_task(
        booking_event_manager.notify_status_change,
        booking.user_id,
        booking.id,
        booking.status.value,
        booking.updated_at.isoformat(),
    )
    return BookingResponse.model_validate(booking)
