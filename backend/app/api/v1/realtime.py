from uuid import UUID

import jwt
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.core.booking_events import booking_event_manager
from app.core.security import decode_access_token
from app.db.models.user import User
from app.db.session import get_db

router = APIRouter(tags=["Realtime"])


@router.websocket("/ws/bookings")
async def booking_status_socket(websocket: WebSocket, db: Session = Depends(get_db)) -> None:
    await websocket.accept()
    user: User | None = None
    try:
        try:
            auth_message = await websocket.receive_json()
        except ValueError:
            await websocket.close(code=4401, reason="Invalid authentication message")
            return
        if not isinstance(auth_message, dict) or auth_message.get("type") != "auth":
            await websocket.close(code=4401, reason="Authentication required")
            return
        token = auth_message.get("token")
        if not isinstance(token, str):
            await websocket.close(code=4401, reason="Invalid access token")
            return
        try:
            claims = decode_access_token(token)
            user_id = UUID(str(claims["sub"]))
        except (jwt.PyJWTError, KeyError, TypeError, ValueError):
            await websocket.close(code=4401, reason="Invalid or expired access token")
            return
        user = db.get(User, user_id)
        if user is None or not user.is_active:
            await websocket.close(code=4401, reason="Account unavailable")
            return

        user_role = user.role
        db.close()
        await booking_event_manager.connect(user.id, user_role, websocket)
        await websocket.send_json({"type": "connected"})
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        if user is not None:
            await booking_event_manager.disconnect(user.id, websocket)
