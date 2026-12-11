from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import MaintenanceRequest, RequestMessage, User, UserRole
from app.schemas import MessageCreate, MessageRead
from app.services import notify_all_managers_live, notify_user_live

router = APIRouter(prefix="/requests/{request_id}/messages", tags=["messages"])


def get_authorized_request(
    db: Session, request_id: int, user: User
) -> MaintenanceRequest:
    req = db.get(MaintenanceRequest, request_id)

    if req is None:
        raise HTTPException(status_code=404, detail="Request not found")

    is_manager = user.role == UserRole.MANAGER
    is_creator = req.created_by_id == user.id
    is_assignee = user.role == UserRole.TECHNICIAN and req.assigned_to_id == user.id

    if not (is_manager or is_creator or is_assignee):
        raise HTTPException(status_code=403, detail="Access denied to this chat")
    return req


@router.get("/get_request_messages", response_model=list[MessageRead])
def get_request_messages(
    request_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)

    db.execute(
        update(RequestMessage)
        .where(
            RequestMessage.request_id == request_id,
            RequestMessage.sender_id != user.id,
            RequestMessage.is_read.is_(False),
        )
        .values(is_read=True)
    )
    db.commit()

    stmt = (
        select(RequestMessage)
        .where(RequestMessage.request_id == request_id)
        .order_by(RequestMessage.id.asc())
    )
    return db.scalars(stmt).all()


@router.post(
    "/send_request_message",
    response_model=MessageRead,
    status_code=status.HTTP_201_CREATED,
)
async def send_request_message(
    request_id: int,
    data: MessageCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = get_authorized_request(db, request_id, user)

    msg = RequestMessage(
        request_id=req.id,
        sender_id=user.id,
        sender_name=user.name,
        sender_role=user.role.value,
        body=data.body,
        attachment_url=data.attachment_url,
        is_read=False,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    msg_payload = MessageRead.model_validate(msg).model_dump(mode="json")
    preview = msg.body[:80] + ("..." if len(msg.body) > 80 else "")

    recipient_ids: set[int] = set()
    if req.created_by_id and req.created_by_id != user.id:
        recipient_ids.add(req.created_by_id)
    if req.assigned_to_id and req.assigned_to_id != user.id:
        recipient_ids.add(req.assigned_to_id)

    for uid in recipient_ids:
        target = db.get(User, uid)

        if target:
            await notify_user_live(
                db=db,
                user=target,
                title=f"Message from {user.name} (Req #{req.id})",
                body=preview,
                notif_type="new_message",
                request_id=req.id,
                request_payload={"message": msg_payload},
            )

        if user.role != UserRole.MANAGER:
            await notify_all_managers_live(
                db=db,
                title=f"New Message on Req #{req.id}",
                body=f"{user.name} ({user.role.value}): {preview}",
                notif_type="new_message",
                request_id=req.id,
                request_payload={"message": msg_payload},
            )

    return msg
