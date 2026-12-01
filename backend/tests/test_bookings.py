from datetime import date, timedelta
from decimal import Decimal

from app.core.security import create_access_token
from app.db.models.service import Service
from app.db.models.user import User, UserRole
from app.core.security import hash_password


def customer(db):
    user = User(name="Customer", email="customer@test.local", password_hash=hash_password("Password123"), role=UserRole.CUSTOMER)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def auth_header(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}


def test_booking_creation_and_ownership(db, client):
    user = customer(db)
    service = Service(name="Cleaning", description="Professional home cleaning service", price=Decimal("75.00"), duration_minutes=60)
    db.add(service)
    db.commit()
    db.refresh(service)

    headers = auth_header(user)
    created = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={"service_id": str(service.id), "booking_date": str(date.today() + timedelta(days=1)), "start_time": "10:30:00", "customer_notes": "Call on arrival"},
    )
    assert created.status_code == 201
    booking = created.json()
    assert booking["total_price"] == "75.00"
    assert booking["status"] == "PENDING"

    assert client.get(f"/api/v1/bookings/{booking['id']}", headers=headers).status_code == 200


def test_cannot_book_inactive_service(db, client):
    user = customer(db)
    service = Service(name="Inactive", description="This service should not be bookable", price=Decimal("20.00"), duration_minutes=30, is_active=False)
    db.add(service)
    db.commit()
    db.refresh(service)

    response = client.post(
        "/api/v1/bookings",
        headers=auth_header(user),
        json={"service_id": str(service.id), "booking_date": str(date.today() + timedelta(days=1)), "start_time": "11:00:00"},
    )
    assert response.status_code == 409


def test_customer_cannot_access_other_booking(db, client):
    first = customer(db)
    second = User(name="Second", email="second@test.local", password_hash=hash_password("Password123"), role=UserRole.CUSTOMER)
    db.add(second)
    service = Service(name="Repair", description="General repair service", price=Decimal("50.00"), duration_minutes=45)
    db.add(service)
    db.commit()
    db.refresh(second)
    db.refresh(service)

    created = client.post(
        "/api/v1/bookings",
        headers=auth_header(first),
        json={"service_id": str(service.id), "booking_date": str(date.today() + timedelta(days=2)), "start_time": "09:00:00"},
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]
    assert client.get(f"/api/v1/bookings/{booking_id}", headers=auth_header(second)).status_code == 403
    assert client.patch(f"/api/v1/bookings/{booking_id}/cancel", headers=auth_header(second)).status_code == 403
