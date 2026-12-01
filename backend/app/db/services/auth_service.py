from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.db.models.refresh_token import RefreshToken
from app.db.models.user import User, UserRole
from app.db.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest


@dataclass(frozen=True)
class AuthTokenPair:
    access_token: str
    refresh_token: str


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)

    def register(self, data: RegisterRequest) -> AuthTokenPair:
        email = str(data.email).lower()
        if self.users.get_by_email(email):
            raise AppException(409, "EMAIL_EXISTS", "A user with this email already exists")
        user = User(
            name=data.name.strip(),
            email=email,
            password_hash=hash_password(data.password),
            role=UserRole.CUSTOMER,
            is_active=True,
        )
        self.users.add(user)
        tokens = self._issue_tokens(user)
        self.db.commit()
        self.db.refresh(user)
        return tokens

    def login(self, data: LoginRequest) -> AuthTokenPair:
        user = self.users.get_by_email(str(data.email).lower())
        if user is None or not verify_password(data.password, user.password_hash):
            raise AppException(401, "INVALID_CREDENTIALS", "Invalid email or password")
        if not user.is_active:
            raise AppException(403, "ACCOUNT_DISABLED", "This account is disabled")
        tokens = self._issue_tokens(user)
        self.db.commit()
        return tokens

    def refresh(self, refresh_token: str) -> AuthTokenPair:
        token_hash = hash_refresh_token(refresh_token)
        stored = self.db.scalar(
            select(RefreshToken)
            .where(RefreshToken.token_hash == token_hash)
            .with_for_update()
        )
        now = datetime.now(UTC)
        if stored is None or stored.revoked_at is not None:
            raise AppException(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired")
        expires_at = stored.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=UTC)
        if expires_at <= now or stored.user is None or not stored.user.is_active:
            stored.revoked_at = now
            self.db.commit()
            raise AppException(401, "INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired")

        user = stored.user
        stored.revoked_at = now
        pair = self._issue_tokens(user)
        self.db.commit()
        return pair

    def logout(self, refresh_token: str | None) -> None:
        if not refresh_token:
            return
        stored = self.db.scalar(
            select(RefreshToken)
            .where(RefreshToken.token_hash == hash_refresh_token(refresh_token))
            .with_for_update()
        )
        if stored is not None and stored.revoked_at is None:
            stored.revoked_at = datetime.now(UTC)
            self.db.commit()

    def _issue_tokens(self, user: User) -> AuthTokenPair:
        raw_refresh_token = create_refresh_token()
        self.db.add(
            RefreshToken(
                user_id=user.id,
                token_hash=hash_refresh_token(raw_refresh_token),
                expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days),
            )
        )
        self.db.flush()
        return AuthTokenPair(
            access_token=create_access_token(user.id, user.role.value),
            refresh_token=raw_refresh_token,
        )
