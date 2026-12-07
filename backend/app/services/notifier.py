import httpx
from fastapi import WebSocket
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Notification, User, UserRole


class WebConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_to_manager(self, payload: dict):
        for connection in list(self.active_connections):
            try:
                await connection.send_json(payload)
            except Exception:
                self.disconnect(connection)


ws_manager = WebConnectionManager()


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
                data: data or {},
            },
            timeout=5.0,
        )
    except Exception as exc:
        print(f"[Expo Push Error] {exc}")


def notify_user(
    db: Session,
    user: User,
    title: str,
    body: str,
    notif_type: str,
    request_id: int | None = None,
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

    if user.expo_push_token:
        send_expo_push(
            token=user.expo_push_token,
            title=title,
            body=body,
            data={"request_id": request_id, "type": notif_type},
        )
        return notif


def notify_all_managers(
    db: Session,
    title: str,
    body: str,
    notif_type: str,
    request_id: int | None = None,
):
    managers = db.scalars(select(User).where(User.role == UserRole.MANAGER)).all()
    for mgr in managers:
        notify_user(db, mgr, title, body, notif_type, request_id)
