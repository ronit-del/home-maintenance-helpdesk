from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import Bill, MaintenanceRequest, User, UserRole
from app.models.bill import PaymentMethod, PaymentStatus
from app.schemas.bill import BillPayOnline, BillRead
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
        raise HTTPException(status_code=409, detail="Bill is already paid")

    bill.payment_status = PaymentStatus.PAID
    bill.payment_method = PaymentMethod.ONLINE
    bill.paid_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bill)

    tech = db.get(User, bill.technician_id)
    if tech:
        await notify_user_live(
            db=db,
            user=tech,
            title="Balance Paid Online!",
            body=f"Resident paid ₹{bill.balance_due:.2f} online for Request #{bill.request_id}.",
            notif_type="bill_paid",
            request_id=bill.request_id,
        )

    await notify_all_managers_live(
        db=db,
        title="Invoice Paid Online",
        body=f"Bill #{bill.id} (₹{bill.balance_due:.2f}) paid for Request #{bill.request_id}.",
        notif_type="bill_paid",
        request_id=bill.request_id,
    )

    return bill
