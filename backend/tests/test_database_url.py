import pytest

from app.db.session import _normalize_database_url


@pytest.mark.parametrize(
    ("database_url", "expected"),
    [
        (
            "postgres://user:password@host:6543/postgres?sslmode=require",
            "postgresql+psycopg://user:password@host:6543/postgres?sslmode=require",
        ),
        (
            "postgresql://user:password@host:6543/postgres?sslmode=require",
            "postgresql+psycopg://user:password@host:6543/postgres?sslmode=require",
        ),
        (
            "postgresql+psycopg://user:password@host:6543/postgres?sslmode=require",
            "postgresql+psycopg://user:password@host:6543/postgres?sslmode=require",
        ),
    ],
)
def test_normalize_database_url_uses_psycopg3(
    database_url: str, expected: str
) -> None:
    assert _normalize_database_url(database_url) == expected
