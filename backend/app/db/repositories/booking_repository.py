from datetime import date
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.db.models.booking import Booking, BookingStatus
from app.db.models.service import Service
from app.db.models.user import User


class BookingRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, booking_id: UUID, for_update: bool = False) -> Booking | None:
        if for_update:
            stmt = select(Booking).where(Booking.id == booking_id)
            stmt = stmt.with_for_update()
        else:
            stmt = select(Booking).options(joinedload(Booking.service), joinedload(Booking.user)).where(Booking.id == booking_id)
        return self.db.scalar(stmt)

    def add(self, booking: Booking) -> Booking:
        self.db.add(booking)
        self.db.flush()
        return booking

    def list_for_user(
        self, user_id: UUID, page: int, page_size: int, status: BookingStatus | None
    ) -> tuple[list[Booking], int]:
        stmt = select(Booking).options(joinedload(Booking.service)).where(Booking.user_id == user_id)
        if status:
            stmt = stmt.where(Booking.status == status)
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = int(self.db.scalar(count_stmt) or 0)
        stmt = stmt.order_by(Booking.booking_date.desc(), Booking.start_time.desc())
        items = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).unique().all())
        return items, total

    def list_admin(
        self,
        page: int,
        page_size: int,
        status: BookingStatus | None,
        booking_date: date | None,
        customer_id: UUID | None,
    ) -> tuple[list[Booking], int]:
        stmt = select(Booking).options(joinedload(Booking.service), joinedload(Booking.user))
        if status:
            stmt = stmt.where(Booking.status == status)
        if booking_date:
            stmt = stmt.where(Booking.booking_date == booking_date)
        if customer_id:
            stmt = stmt.where(Booking.user_id == customer_id)
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = int(self.db.scalar(count_stmt) or 0)
        stmt = stmt.order_by(Booking.booking_date.desc(), Booking.start_time.desc())
        items = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).unique().all())
        return items, total

    def dashboard_counts(self) -> dict[str, int]:
        status_rows = self.db.execute(
            select(Booking.status, func.count()).group_by(Booking.status)
        ).all()
        counts = {str(status.value): count for status, count in status_rows}
        counts["total"] = sum(counts.values())
        counts["customers"] = int(self.db.scalar(select(func.count()).select_from(User)) or 0)
        counts["active_services"] = int(
            self.db.scalar(select(func.count()).select_from(Service).where(Service.is_active.is_(True))) or 0
        )
        return counts
