from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import Notification, User
from app.services import *

router = APIRouter(prefix="/notifications", tags=["notifications"])


class PushTokenRegister(BaseModel):
    expo_push_token: str


@router.post("/register_push_token")
def register_push_token(
    data: PushTokenRegister,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.expo_push_token = data.expo_push_token
    db.commit()
    return {"status": "registered"}


@router.get("/get_notification")
def get_notification(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.id.desc())
        .limit(30)
    ).all()


@router.patch("/mark_as_read/{notif_id}/read")
def mark_as_read(
    notif_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.scalar(
        select(Notification).where(
            Notification.id == notif_id,
            Notification.user_id == user.id,
        )
    )

    if notif:
        notif.is_read = True
        db.commit()

        return {"status": "ok"}


@router.patch("/mark_all_read")
def mark_all_read(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.execute(
        update(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.commit()
    return {"status": "ok"}


# Live WebSocket endpoint for React Manager Web Dashboard
@router.websocket("/ws/user/{user_id}")
async def user_ws(user_id: int, websocket: WebSocket):
    await ws_manager.connect_user(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_user(user_id, websocket)


@router.websocket("/ws/manager")
async def manager_ws(websocket: WebSocket):
    await ws_manager.connect_manager(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_manager(websocket)
