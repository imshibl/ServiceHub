from datetime import date
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.db.models.booking import Booking, BookingStatus
from app.db.models.user import User
from app.db.repositories.booking_repository import BookingRepository
from app.db.repositories.service_repository import ServiceRepository
from app.db.services.service_service import ServiceService
from app.schemas.booking import BookingCreate
from app.schemas.common import PaginatedData

ALLOWED_TRANSITIONS: dict[BookingStatus, set[BookingStatus]] = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: {BookingStatus.COMPLETED},
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}


class BookingService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = BookingRepository(db)
        self.services = ServiceRepository(db)

    def create(self, user: User, data: BookingCreate) -> Booking:
        service = self.services.get_by_id(data.service_id)
        if service is None:
            raise AppException(404, "NOT_FOUND", "Service not found")
        if not service.is_active:
            raise AppException(409, "SERVICE_INACTIVE", "This service is not available")
        if data.booking_date < date.today():
            raise AppException(422, "INVALID_BOOKING_DATE", "Booking date cannot be in the past")
        booking = Booking(
            user_id=user.id,
            service_id=service.id,
            booking_date=data.booking_date,
            start_time=data.start_time,
            customer_notes=data.customer_notes,
            status=BookingStatus.PENDING,
            total_price=service.price,
        )
        self.repository.add(booking)
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def list_for_user(
        self, user: User, page: int, page_size: int, status: BookingStatus | None
    ) -> PaginatedData[Booking]:
        items, total = self.repository.list_for_user(user.id, page, page_size, status)
        return PaginatedData(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    def get_for_user(self, booking_id: UUID, user: User) -> Booking:
        booking = self.repository.get_by_id(booking_id)
        if booking is None:
            raise AppException(404, "NOT_FOUND", "Booking not found")
        if booking.user_id != user.id:
            raise AppException(403, "FORBIDDEN", "You cannot access another customer's booking")
        return booking

    def cancel_for_user(self, booking_id: UUID, user: User) -> Booking:
        booking = self.repository.get_by_id(booking_id, for_update=True)
        if booking is None:
            raise AppException(404, "NOT_FOUND", "Booking not found")
        if booking.user_id != user.id:
            raise AppException(403, "FORBIDDEN", "You cannot cancel another customer's booking")
        if booking.status not in {BookingStatus.PENDING, BookingStatus.CONFIRMED}:
            raise AppException(409, "INVALID_TRANSITION", "This booking cannot be cancelled")
        booking.status = BookingStatus.CANCELLED
        self.db.commit()
        self.db.refresh(booking)
        return booking

    def list_admin(
        self,
        page: int,
        page_size: int,
        status: BookingStatus | None,
        booking_date: date | None,
        customer_id: UUID | None,
    ) -> PaginatedData[Booking]:
        items, total = self.repository.list_admin(page, page_size, status, booking_date, customer_id)
        return PaginatedData(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            pages=(total + page_size - 1) // page_size,
        )

    def update_status(self, booking_id: UUID, new_status: BookingStatus) -> Booking:
        booking = self.repository.get_by_id(booking_id, for_update=True)
        if booking is None:
            raise AppException(404, "NOT_FOUND", "Booking not found")
        if new_status not in ALLOWED_TRANSITIONS[booking.status]:
            raise AppException(
                409,
                "INVALID_TRANSITION",
                f"{booking.status.value} cannot transition to {new_status.value}",
            )
        booking.status = new_status
        self.db.commit()
        self.db.refresh(booking)
        return booking
