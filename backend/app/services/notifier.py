import httpx
from fastapi import WebSocket
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Notification, User, UserRole


class LiveConnectionManager:
    def __init__(self):
        # Maps user_id -> list of active WebSockets (supports multiple tabs/devices)
        self.user_connections: dict[int, list[WebSocket]] = {}
        self.manager_connections: list[WebSocket] = []

    async def connect_user(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        self.user_connections.setdefault(user_id, []).append(websocket)

    def disconnect_user(self, user_id: int, websocket: WebSocket):
        conns = self.user_connections.get(user_id, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns and user_id in self.user_connections:
            del self.user_connections[user_id]

    async def connect_manager(self, websocket: WebSocket):
        await websocket.accept()
        self.manager_connections.append(websocket)

    def disconnect_manager(self, websocket: WebSocket):
        if websocket in self.manager_connections:
            self.manager_connections.remove(websocket)

    async def send_to_user(self, user_id: int, payload: dict):
        for ws in list(self.user_connections.get(user_id, [])):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect_user(user_id, ws)

    async def broadcast_to_managers(self, payload: dict):
        for ws in list(self.manager_connections):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect_manager(ws)


ws_manager = LiveConnectionManager()


def send_expo_push(token: str, title: str, body: str, data: dict | None = None):
    if not token or not token.startswith("ExponentPushToken"):
        return
    try:
        httpx.post(
            "https://exp.host/--/api/v2/push/send",
            json={
                "to": token,
                "sound": "default",
                "title": title,
                "body": body,
                "data": data or {},
            },
            timeout=5.0,
        )
    except Exception as exc:
        print(f"[Expo Push Error] {exc}")


async def notify_user_live(
    db: Session,
    user: User,
    title: str,
    body: str,
    notif_type: str,
    request_id: int | None = None,
    request_payload: dict | None = None,
) -> Notification:
    notif = Notification(
        user_id=user.id,
        request_id=request_id,
        title=title,
        body=body,
        type=notif_type,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)

    # 1. Instant WebSocket push if user has app/browser open
    await ws_manager.send_to_user(
        user.id,
        {
            "event": notif_type,
            "notification": {
                "id": notif.id,
                "request_id": notif.request_id,
                "title": notif.title,
                "body": notif.body,
                "type": notif.type,
                "is_read": notif.is_read,
                "created_at": notif.created_at.isoformat(),
            },
            "notification_id": notif.id,
            "request_id": request_id,
            "request": request_payload,
            "title": title,
            "body": body,
        },
    )

    # 2. Expo Mobile Push if user has a mobile device token
    if user.expo_push_token:
        send_expo_push(
            token=user.expo_push_token,
            title=title,
            body=body,
            data={"request_id": request_id, "type": notif_type},
        )
    return notif


async def notify_all_managers_live(
    db: Session,
    title: str,
    body: str,
    notif_type: str,
    request_id: int | None = None,
    request_payload: dict | None = None,
):
    managers = db.scalars(select(User).where(User.role == UserRole.MANAGER)).all()
    for mgr in managers:
        notif = Notification(
            user_id=mgr.id,
            request_id=request_id,
            title=title,
            body=body,
            type=notif_type,
        )
        db.add(notif)
    db.commit()

    await ws_manager.broadcast_to_managers(
        {
            "event": notif_type,
            "request_id": request_id,
            "request": request_payload,
            "title": title,
            "body": body,
        }
    )
