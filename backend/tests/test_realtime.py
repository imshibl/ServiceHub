from datetime import date, time, timedelta
from decimal import Decimal

import pytest
from starlette.websockets import WebSocketDisconnect

from app.core.security import create_access_token, hash_password
from app.db.models.booking import Booking, BookingStatus
from app.db.models.service import Service
from app.db.models.user import User, UserRole


def test_websocket_receives_booking_status_change(db, client):
    user = User(
        name="Socket User",
        email="socket@example.com",
        password_hash=hash_password("Secure123!"),
        role=UserRole.CUSTOMER,
    )
    admin = User(
        name="Socket Admin",
        email="socket-admin@example.com",
        password_hash=hash_password("Secure123!"),
        role=UserRole.ADMIN,
    )
    service = Service(
        name="Socket Service",
        description="Service created for WebSocket status test",
        price=Decimal("40.00"),
        duration_minutes=45,
    )
    db.add_all([user, admin, service])
    db.flush()
    booking = Booking(
        user_id=user.id,
        service_id=service.id,
        booking_date=date.today() + timedelta(days=1),
        start_time=time(10, 0),
        status=BookingStatus.PENDING,
        total_price=Decimal("40.00"),
    )
    db.add(booking)
    db.commit()
    db.refresh(user)
    db.refresh(admin)
    db.refresh(booking)
    token = create_access_token(user.id, user.role.value)
    admin_token = create_access_token(admin.id, admin.role.value)

    with client.websocket_connect("/api/v1/ws/bookings") as websocket:
        websocket.send_json({"type": "auth", "token": token})
        assert websocket.receive_json() == {"type": "connected"}
        assert not db.in_transaction()
        response = client.patch(
            f"/api/v1/admin/bookings/{booking.id}/status",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "CONFIRMED"},
        )
        assert response.status_code == 200
        event = websocket.receive_json()
        assert event["type"] == "booking.status.updated"
        assert event["booking_id"] == str(booking.id)
        assert event["status"] == "CONFIRMED"


def test_websocket_rejects_invalid_access_token(client):
    with client.websocket_connect("/api/v1/ws/bookings") as websocket:
        websocket.send_json({"type": "auth", "token": "invalid"})
        with pytest.raises(WebSocketDisconnect) as error:
            websocket.receive_json()
        assert error.value.code == 4401
