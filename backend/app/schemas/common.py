from typing import Generic, TypeVar
from dataclasses import dataclass

from pydantic import BaseModel

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int


@dataclass
class PaginatedData(Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int
