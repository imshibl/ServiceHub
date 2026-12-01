import jwt
from uuid import UUID
from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import decode_access_token
from app.db.models.user import User, UserRole
from app.db.session import get_db


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise AppException(401, "UNAUTHORIZED", "Authentication required")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        payload = decode_access_token(token)
        user_id = UUID(str(payload["sub"]))
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise AppException(401, "UNAUTHORIZED", "Invalid or expired token")
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise AppException(401, "UNAUTHORIZED", "User account is inactive or unavailable")
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise AppException(403, "FORBIDDEN", "Administrator access required")
    return current_user
