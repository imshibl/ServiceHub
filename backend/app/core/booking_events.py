import asyncio
from uuid import UUID

from fastapi import WebSocket
from starlette.websockets import WebSocketDisconnect

from app.db.models.user import UserRole


class BookingEventManager:
    def __init__(self) -> None:
        self._connections: dict[UUID, set[WebSocket]] = {}
        self._roles: dict[WebSocket, UserRole] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: UUID, role: UserRole, websocket: WebSocket) -> None:
        async with self._lock:
            self._connections.setdefault(user_id, set()).add(websocket)
            self._roles[websocket] = role

    async def disconnect(self, user_id: UUID, websocket: WebSocket) -> None:
        async with self._lock:
            sockets = self._connections.get(user_id)
            if sockets is not None:
                sockets.discard(websocket)
                if not sockets:
                    self._connections.pop(user_id, None)
            self._roles.pop(websocket, None)

    async def notify_status_change(
        self,
        customer_id: UUID,
        booking_id: UUID,
        status: str,
        updated_at: str,
    ) -> None:
        payload = {
            "type": "booking.status.updated",
            "booking_id": str(booking_id),
            "status": status,
            "updated_at": updated_at,
        }
        async with self._lock:
            recipients = [
                (user_id, websocket)
                for user_id, sockets in self._connections.items()
                for websocket in sockets
                if user_id == customer_id or self._roles.get(websocket) == UserRole.ADMIN
            ]

        failed: list[tuple[UUID, WebSocket]] = []
        for user_id, websocket in recipients:
            try:
                await websocket.send_json(payload)
            except (WebSocketDisconnect, RuntimeError):
                failed.append((user_id, websocket))
        for user_id, websocket in failed:
            await self.disconnect(user_id, websocket)


booking_event_manager = BookingEventManager()
