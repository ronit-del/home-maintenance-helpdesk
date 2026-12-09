from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import Bill, MaintenanceRequest, User, UserRole
from app.models.bill import PaymentMethod, PaymentStatus
from app.schemas.bill import BillPayOnline, BillRead
from app.schemas.maintenance_request import RequestRead
from app.services.notifier import notify_all_managers_live, notify_user_live

router = APIRouter(prefix="/bills", tags=["bills"])


@router.get("", response_model=list[BillRead])
def list_my_bills(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Bill).order_by(Bill.id.desc())
    if user.role == UserRole.RESIDENT:
        stmt = stmt.where(Bill.resident_id == user.id)
    elif user.role == UserRole.TECHNICIAN:
        stmt = stmt.where(Bill.technician_id == user.id)
    return db.scalars(stmt).all()


@router.get("/{bill_id}", response_model=BillRead)
def get_bill(
    bill_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = db.get(Bill, bill_id)
    if bill is None:
        raise HTTPException(status_code=404, detail="Bill not found")
    if user.role == UserRole.RESIDENT and bill.resident_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    if user.role == UserRole.TECHNICIAN and bill.technician_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return bill


@router.post("/{bill_id}/pay", response_model=BillRead)
async def pay_bill_online(
    bill_id: int,
    data: BillPayOnline,
    user: User = Depends(require_roles(UserRole.RESIDENT)),
    db: Session = Depends(get_db),
):
    bill = db.get(Bill, bill_id)
    if bill is None or bill.resident_id != user.id:
        raise HTTPException(status_code=404, detail="Bill not found")
    if bill.payment_status == PaymentStatus.PAID:
        raise HTTPException(status_code=409, detail="Bill is already fully paid")

    current_due = Decimal(bill.balance_due)
    pay_amount = (
        Decimal(str(data.amount_paid)) if data.amount_paid is not None else current_due
    )
    if pay_amount > current_due:
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount (₹{pay_amount:.2f}) cannot exceed balance due (₹{current_due:.2f})",
        )

    bill.already_paid = Decimal(bill.already_paid) + pay_amount
    bill.balance_due = max(Decimal("0.00"), current_due - pay_amount)
    bill.payment_method = data.payment_method
    bill.transaction_ref = (
        data.transaction_ref or ""
    ).strip() or f"TXN-{bill.id}-{int(datetime.now(timezone.utc).timestamp())}"

    if bill.balance_due == Decimal("0.00"):
        bill.payment_status = PaymentStatus.PAID
        bill.paid_at = datetime.now(timezone.utc)
    else:
        bill.payment_status = PaymentStatus.PARTIAL

    db.commit()
    db.refresh(bill)

    req = db.get(MaintenanceRequest, bill.request_id)
    req_payload = (
        RequestRead.model_validate(req).model_dump(mode="json") if req else None
    )
    method_label = bill.payment_method.value.replace("_", " ").upper()

    tech = db.get(User, bill.technician_id)
    if tech:
        await notify_user_live(
            db=db,
            user=tech,
            title=(
                "Payment Received!"
                if bill.payment_status == PaymentStatus.PAID
                else "Partial Payment Received!"
            ),
            body=f"Resident paid ₹{pay_amount:.2f} via {method_label} for Request #{bill.request_id}.",
            notif_type="bill_paid",
            request_id=bill.request_id,
            request_payload=req_payload,
        )

    await notify_all_managers_live(
        db=db,
        title="Invoice Payment Recorded",
        body=f"Bill #{bill.id}: ₹{pay_amount:.2f} via {method_label} (Remaining: ₹{bill.balance_due:.2f}).",
        notif_type="bill_paid",
        request_id=bill.request_id,
        request_payload=req_payload,
    )

    return bill
