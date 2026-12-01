from datetime import date, time
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

from app.db.models.booking import BookingStatus
from app.schemas.auth import UserResponse
from app.schemas.service import ServiceResponse


class BookingCreate(BaseModel):
    service_id: UUID
    booking_date: date
    start_time: time
    customer_notes: str | None = Field(default=None, max_length=2000)


class BookingStatusUpdate(BaseModel):
    status: BookingStatus


class BookingResponse(BaseModel):
    id: UUID
    user_id: UUID
    service_id: UUID
    booking_date: date
    start_time: time
    customer_notes: str | None
    status: BookingStatus
    total_price: Decimal
    service: ServiceResponse

    model_config = {"from_attributes": True}


class AdminBookingResponse(BookingResponse):
    user: UserResponse
