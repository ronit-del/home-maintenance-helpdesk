from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import CallLog, MaintenanceRequest, User, UserRole
from app.routers.messages import get_authorized_request
from app.schemas.call_log import CallComplete, CallInitiate, CallLogRead
from app.services.notifier import notify_user_live
from pydantic import BaseModel


class CallSignal(BaseModel):
    target_user_id: int
    signal_type: str  # "offer" | "answer" | "ice"
    payload: dict


router = APIRouter(prefix="/requests/{request_id}/calls", tags=["calls"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "calls"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.get("", response_model=list[CallLogRead])
def list_request_calls(
    request_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)
    stmt = (
        select(CallLog)
        .where(CallLog.request_id == request_id)
        .order_by(CallLog.id.desc())
    )
    return db.scalars(stmt).all()


@router.post("", response_model=CallLogRead, status_code=status.HTTP_201_CREATED)
async def initiate_call(
    request_id: int,
    data: CallInitiate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req: MaintenanceRequest = get_authorized_request(db, request_id, user)

    # Determine target recipient automatically if receiver_id wasn't explicitly passed
    target_id = data.receiver_id
    if not target_id:
        if user.role == UserRole.RESIDENT:
            target_id = req.assigned_to_id
        else:
            target_id = req.created_by_id

    if not target_id:
        raise HTTPException(
            status_code=400,
            detail="No technician or resident is assigned to receive this call yet.",
        )

    call = CallLog(
        request_id=req.id,
        caller_id=user.id,
        caller_name=user.name,
        caller_role=user.role.value,
        receiver_id=target_id,
        call_type=data.call_type,
        status="ringing",
    )
    db.add(call)
    db.commit()
    db.refresh(call)

    target = db.get(User, target_id)
    if target:
        call_label = "Video Call" if data.call_type == "video" else "Voice Call"
        await notify_user_live(
            db=db,
            user=target,
            title=f"Incoming {call_label} from {user.name}",
            body=f"Request #{req.id}: {req.title}",
            notif_type="incoming_call",
            request_id=req.id,
            request_payload={
                "call": CallLogRead.model_validate(call).model_dump(mode="json")
            },
        )

    return call


@router.patch("/{call_id}/answer", response_model=CallLogRead)
async def answer_call(
    request_id: int,
    call_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)
    call = db.get(CallLog, call_id)
    if not call or call.request_id != request_id:
        raise HTTPException(status_code=404, detail="Call log not found")

    call.status = "connected"
    call.started_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(call)

    # Notify the caller that the receiver picked up
    caller = db.get(User, call.caller_id)
    if caller:
        await notify_user_live(
            db=db,
            user=caller,
            title=f"{user.name} answered your call",
            body=f"Connected on Request #{request_id}",
            notif_type="call_answered",
            request_id=request_id,
            request_payload={
                "call": CallLogRead.model_validate(call).model_dump(mode="json")
            },
        )

    return call


@router.patch("/{call_id}/end", response_model=CallLogRead)
async def end_call(
    request_id: int,
    call_id: int,
    data: CallComplete,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)
    call = db.get(CallLog, call_id)
    if not call or call.request_id != request_id:
        raise HTTPException(status_code=404, detail="Call log not found")

    call.status = data.status
    call.duration_seconds = data.duration_seconds
    call.ended_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(call)

    # Notify the other party so their call screen closes immediately
    other_user_id = call.receiver_id if user.id == call.caller_id else call.caller_id
    if other_user_id:
        other_user = db.get(User, other_user_id)
        if other_user:
            await notify_user_live(
                db=db,
                user=other_user,
                title="Call Ended",
                body=f"Call on Request #{request_id} ended ({data.status})",
                notif_type="call_ended",
                request_id=request_id,
                request_payload={
                    "call": CallLogRead.model_validate(call).model_dump(mode="json")
                },
            )

    return call


@router.post("/{call_id}/recording", response_model=CallLogRead)
async def upload_call_recording(
    request_id: int,
    call_id: int,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)
    call = db.get(CallLog, call_id)
    if not call or call.request_id != request_id:
        raise HTTPException(status_code=404, detail="Call log not found")

    ext = Path(file.filename or "recording.m4a").suffix or ".m4a"
    safe_name = f"req_{request_id}_call_{call_id}_{uuid4().hex[:8]}{ext}"
    dest = UPLOAD_DIR / safe_name

    content = await file.read()
    dest.write_bytes(content)

    call.recording_url = f"/uploads/calls/{safe_name}"
    db.commit()
    db.refresh(call)
    return call


@router.post("/{call_id}/signal", status_code=status.HTTP_204_NO_CONTENT)
async def relay_call_signal(
    request_id: int,
    call_id: int,
    data: CallSignal,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_authorized_request(db, request_id, user)
    target = db.get(User, data.target_user_id)
    if target:
        await notify_user_live(
            db=db,
            user=target,
            title="Call Signal",
            body="",
            notif_type="call_signal",
            request_id=request_id,
            request_payload={
                "call_id": call_id,
                "from_user_id": user.id,
                "signal_type": data.signal_type,
                "payload": data.payload,
            },
        )
