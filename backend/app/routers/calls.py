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

    call = CallLog(
        request_id=req.id,
        caller_id=user.id,
        caller_name=user.name,
        caller_role=user.role.value,
        receiver_id=target_id,
        status="initiated",
    )
    db.add(call)
    db.commit()
    db.refresh(call)

    if target_id:
        target = db.get(User, target_id)
        if target:
            await notify_user_live(
                db=db,
                user=target,
                title=f"Incoming Call from {user.name}",
                body=f"Request #{req.id}: {req.title}",
                notif_type="incoming_call",
                request_id=req.id,
                request_payload={
                    "call": CallLogRead.model_validate(call).model_dump(mode="json")
                },
            )

    return call


@router.patch("/{call_id}/end", response_model=CallLogRead)
def end_call(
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
