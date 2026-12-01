import argparse

from app.core.security import hash_password
from app.db.models.user import User, UserRole
from app.db.session import SessionLocal


def create_admin(name: str, email: str, password: str) -> None:
    db = SessionLocal()
    try:
        normalized_email = email.strip().lower()
        existing = db.query(User).filter(User.email == normalized_email).first()
        if existing:
            raise RuntimeError("A user with this email already exists")
        db.add(
            User(
                name=name.strip(),
                email=normalized_email,
                password_hash=hash_password(password),
                role=UserRole.ADMIN,
                is_active=True,
            )
        )
        db.commit()
        print(f"Administrator created: {normalized_email}")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create a ServiceHub administrator")
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()
    create_admin(args.name, args.email, args.password)
