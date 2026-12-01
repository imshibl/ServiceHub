from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class ServiceBase(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=10, max_length=5000)
    price: Decimal = Field(gt=-1, decimal_places=2)
    duration_minutes: int = Field(gt=0, le=1440)


class ServiceCreate(ServiceBase):
    is_active: bool = True


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, min_length=10, max_length=5000)
    price: Decimal | None = Field(default=None, gt=-1, decimal_places=2)
    duration_minutes: int | None = Field(default=None, gt=0, le=1440)
    is_active: bool | None = None


class ServiceResponse(BaseModel):
    id: UUID
    name: str
    description: str
    price: Decimal
    duration_minutes: int
    is_active: bool

    model_config = {"from_attributes": True}
