from datetime import date, time, timedelta
from decimal import Decimal

from app.core.security import create_access_token, hash_password
from app.db.models.booking import Booking, BookingStatus
from app.db.models.service import Service
from app.db.models.user import User, UserRole


def add_admin(db):
    admin = User(name="Admin", email="admin@test.local", password_hash=hash_password("Password123"), role=UserRole.ADMIN)
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


def header(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}


def test_admin_authorization(db, client):
    customer = User(name="Customer", email="customer@test.local", password_hash=hash_password("Password123"), role=UserRole.CUSTOMER)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    assert client.get("/api/v1/admin/dashboard", headers=header(customer)).status_code == 403

    admin = add_admin(db)
    assert client.get("/api/v1/admin/dashboard", headers=header(admin)).status_code == 200


def test_admin_customer_list_excludes_admin_accounts(db, client):
    admin = add_admin(db)
    customer = User(
        name="Customer",
        email="customer@test.local",
        password_hash=hash_password("Password123"),
        role=UserRole.CUSTOMER,
    )
    db.add(customer)
    db.commit()

    response = client.get("/api/v1/admin/users?page_size=100", headers=header(admin))

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert [user["email"] for user in data["items"]] == ["customer@test.local"]


def test_valid_and_invalid_status_transitions(db, client):
    admin = add_admin(db)
    customer = User(name="Customer", email="customer@test.local", password_hash=hash_password("Password123"), role=UserRole.CUSTOMER)
    service = Service(name="Repair", description="Household repair service", price=Decimal("60.00"), duration_minutes=60)
    db.add_all([customer, service])
    db.flush()
    booking = Booking(user_id=customer.id, service_id=service.id, booking_date=date.today() + timedelta(days=1), start_time=time(12, 0), status=BookingStatus.PENDING, total_price=Decimal("60.00"))
    db.add(booking)
    db.commit()
    db.refresh(booking)

    response = client.patch(
        f"/api/v1/admin/bookings/{booking.id}/status",
        headers=header(admin),
        json={"status": "CONFIRMED"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "CONFIRMED"

    invalid = client.patch(
        f"/api/v1/admin/bookings/{booking.id}/status",
        headers=header(admin),
        json={"status": "COMPLETED"},
    )
    assert invalid.status_code == 409
