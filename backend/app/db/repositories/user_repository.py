from sqlalchemy import select
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models.user import User, UserRole


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email.lower()))

    def get_by_id(self, user_id: object) -> User | None:
        return self.db.get(User, user_id)

    def add(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user

    def list_customers(self, page: int, page_size: int, search: str | None) -> tuple[list[User], int]:
        stmt = select(User).where(User.role == UserRole.CUSTOMER).order_by(User.created_at.desc())
        if search:
            pattern = f"%{search.lower()}%"
            stmt = stmt.where(User.email.ilike(pattern))
        count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
        total = int(self.db.scalar(count_stmt) or 0)
        items = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all())
        return items, total
