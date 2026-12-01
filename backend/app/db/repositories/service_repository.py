from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models.service import Service


class ServiceRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, service_id: object) -> Service | None:
        return self.db.get(Service, service_id)

    def list(
        self,
        page: int,
        page_size: int,
        search: str | None,
        active_only: bool,
        sort: str,
    ) -> tuple[list[Service], int]:
        stmt = select(Service)
        if active_only:
            stmt = stmt.where(Service.is_active.is_(True))
        if search:
            pattern = f"%{search}%"
            stmt = stmt.where(func.lower(Service.name).contains(pattern.lower()))

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = int(self.db.scalar(count_stmt) or 0)

        if sort == "price_asc":
            stmt = stmt.order_by(Service.price.asc())
        elif sort == "price_desc":
            stmt = stmt.order_by(Service.price.desc())
        elif sort == "name":
            stmt = stmt.order_by(Service.name.asc())
        else:
            stmt = stmt.order_by(Service.created_at.desc())
        items = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all())
        return items, total

    def add(self, service: Service) -> Service:
        self.db.add(service)
        self.db.flush()
        return service
