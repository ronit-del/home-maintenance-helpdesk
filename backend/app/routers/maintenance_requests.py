from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import (
    Address,
    Bill,
    Category,
    MaintenanceRequest,
    RequestStatus,
    ServiceAddon,
    Subcategory,
    User,
    UserRole,
)
from app.models.bill import PaymentMethod, PaymentStatus
from app.models.service_catalog import PricingType
from app.services.ai_matcher import AIMatchResult
from app.schemas.bill import CompleteAndBillCreate
from app.schemas.maintenance_request import (
    RequestAssign,
    RequestCreate,
    RequestDecline,
    RequestPriorityUpdate,
    RequestRead,
    RequestReopen,
    RequestStatusUpdate,
)
from app.services.ai_matcher import recommend_technician_for_request
from app.services.notifier import notify_all_managers_live, notify_user_live

router = APIRouter(prefix="/requests", tags=["maintenance requests"])

S = RequestStatus

# (current status, new status): who can make the change
TRANSITIONS = {
    (S.OPEN, S.CANCELLED): {"creator", "manager"},
    (S.ASSIGNED, S.IN_PROGRESS): {"assignee"},
    (S.ASSIGNED, S.CANCELLED): {"manager"},
    (S.REOPENED, S.IN_PROGRESS): {"assignee"},
    (S.IN_PROGRESS, S.RESOLVED): {"assignee"},
    (S.IN_PROGRESS, S.CANCELLED): {"manager"},
    (S.RESOLVED, S.CLOSED): {"creator", "manager"},
    (S.RESOLVED, S.IN_PROGRESS): {"creator", "manager"},
}


def visible_requests(user: User):
    query = select(MaintenanceRequest)
    if user.role == UserRole.MANAGER:
        return query

    created = MaintenanceRequest.created_by_id == user.id
    if user.role == UserRole.TECHNICIAN:
        return query.where(or_(created, MaintenanceRequest.assigned_to_id == user.id))
    return query.where(created)


def get_request_or_404(
    db: Session, request_id: int, user: User, lock: bool = False
) -> MaintenanceRequest:
    query = visible_requests(user).where(MaintenanceRequest.id == request_id)
    if lock:  # prevents two updates to the same request at once
        query = query.with_for_update()

    item = db.scalar(query)
    if item is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return item


def save(db: Session, item: MaintenanceRequest) -> MaintenanceRequest:
    db.commit()
    db.refresh(item)
    return item


@router.post("", response_model=RequestRead, status_code=status.HTTP_201_CREATED)
async def create_request(
    data: RequestCreate,
    user: User = Depends(require_roles(UserRole.RESIDENT)),
    db: Session = Depends(get_db),
):
    category = db.get(Category, data.category_id)
    if category is None or not category.is_active:
        raise HTTPException(status_code=404, detail="Category not found")

    subcategory = None
    base_total = Decimal("0.00")
    if data.subcategory_id is not None:
        subcategory = db.get(Subcategory, data.subcategory_id)
        if (
            subcategory is None
            or not subcategory.is_active
            or subcategory.category_id != category.id
        ):
            raise HTTPException(status_code=404, detail="Subcategory not found")

        if data.quantity < subcategory.min_quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Minimum quantity for {subcategory.name} is {subcategory.min_quantity}",
            )

        if subcategory.pricing_type == PricingType.FIXED:
            base_total = Decimal(subcategory.base_price)
        else:
            base_total = Decimal(subcategory.base_price) * data.quantity

    addon_snapshots = []
    addons_total = Decimal("0.00")
    if data.addon_ids:
        unique_ids = list(dict.fromkeys(data.addon_ids))
        addons = db.scalars(
            select(ServiceAddon).where(
                ServiceAddon.id.in_(unique_ids),
                ServiceAddon.category_id == category.id,
                ServiceAddon.is_active.is_(True),
            )
        ).all()
        if len(addons) != len(unique_ids):
            raise HTTPException(
                status_code=400, detail="One or more add-ons are invalid"
            )

        for addon in addons:
            addons_total += Decimal(addon.price)
            addon_snapshots.append(
                {"id": addon.id, "name": addon.name, "price": float(addon.price)}
            )

    if data.address is not None:
        addr = Address(**data.address.model_dump(), user_id=user.id)
        db.add(addr)
        db.flush()
        address_id = addr.id
        if user.address_id is None:
            user.address_id = address_id
    else:
        addr = db.get(Address, data.address_id)
        if addr is None or addr.user_id != user.id:
            raise HTTPException(status_code=404, detail="Address not found")
        address_id = addr.id

    estimated = base_total + addons_total
    advance_paid = min(estimated, Decimal(str(getattr(data, "advance_paid", 0) or 0)))

    item = MaintenanceRequest(
        title=data.title,
        description=data.description,
        category_id=category.id,
        subcategory_id=subcategory.id if subcategory else None,
        quantity=data.quantity,
        selected_addons=addon_snapshots,
        estimated_total=estimated,
        advance_paid=advance_paid,
        contact_phone=data.contact_phone or user.phone,
        address_id=address_id,
        created_by_id=user.id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)

    # AI auto-assign nearby technician (runs for BOTH new and saved addresses)
    ai_match = recommend_technician_for_request(db, item)
    item.priority = ai_match.suggested_priority
    if ai_match.recommended_technician_id is not None:
        item.assigned_to_id = ai_match.recommended_technician_id
        item.status = S.ASSIGNED

    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    # Notify Assigned Technician
    if saved_item.assigned_to_id:
        tech = db.get(User, saved_item.assigned_to_id)
        if tech:
            await notify_user_live(
                db=db,
                user=tech,
                title="New Job Assigned!",
                body=f"{saved_item.category.name} in {saved_item.address.area_locality}. Tap to accept or decline.",
                notif_type="job_assigned",
                request_id=saved_item.id,
                request_payload=req_payload,
            )

    # Notify Web Managers (already broadcasts over ws_manager internally)
    await notify_all_managers_live(
        db=db,
        title="New Service Request",
        body=f"#{saved_item.id} ({saved_item.category.name}) created by {user.name}.",
        notif_type="request_created",
        request_id=saved_item.id,
        request_payload=req_payload,
    )

    return saved_item


@router.get("", response_model=list[RequestRead])
def list_requests(
    status_filter: RequestStatus | None = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = visible_requests(user)
    if status_filter:
        query = query.where(MaintenanceRequest.status == status_filter)

    query = query.order_by(MaintenanceRequest.id.desc()).limit(limit).offset(offset)
    return db.scalars(query).all()


@router.get("/{request_id}", response_model=RequestRead)
def get_request(
    request_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_request_or_404(db, request_id, user)


@router.patch("/{request_id}/assign", response_model=RequestRead)
async def assign_request(
    request_id: int,
    data: RequestAssign,
    user: User = Depends(require_roles(UserRole.MANAGER)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.status not in {S.OPEN, S.ASSIGNED, S.IN_PROGRESS, S.REOPENED}:
        raise HTTPException(status_code=409, detail="Request can't be assigned now")

    technician = db.get(User, data.technician_id)
    if (
        technician is None
        or not technician.is_active
        or technician.role != UserRole.TECHNICIAN
    ):
        raise HTTPException(status_code=400, detail="Invalid technician")

    item.assigned_to_id = technician.id
    item.status = S.ASSIGNED
    item.accepted_at = None
    item.decline_reason = None
    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    await notify_user_live(
        db=db,
        user=technician,
        title="New Job Assigned!",
        body=f"Manager assigned Request #{saved_item.id} ({saved_item.category.name}) to you.",
        notif_type="job_assigned",
        request_id=saved_item.id,
        request_payload=req_payload,
    )
    return saved_item


@router.get("/{request_id}/ai-recommend", response_model=AIMatchResult)
def get_ai_recommendation(
    request_id: int,
    user: User = Depends(require_roles(UserRole.MANAGER)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user)
    return recommend_technician_for_request(db, item)


@router.patch("/{request_id}/priority", response_model=RequestRead)
def update_priority(
    request_id: int,
    data: RequestPriorityUpdate,
    user: User = Depends(require_roles(UserRole.MANAGER)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.status in {S.CLOSED, S.CANCELLED}:
        raise HTTPException(status_code=409, detail="Request is already finished")

    item.priority = data.priority
    return save(db, item)


@router.patch("/{request_id}/status", response_model=RequestRead)
async def update_status(
    request_id: int,
    data: RequestStatusUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)

    allowed = TRANSITIONS.get((item.status, data.status))
    if allowed is None:
        raise HTTPException(
            status_code=409,
            detail=f"Can't change from {item.status.value} to {data.status.value}",
        )

    actors = set()
    if user.role == UserRole.MANAGER:
        actors.add("manager")
    if item.created_by_id == user.id:
        actors.add("creator")
    if user.role == UserRole.TECHNICIAN and item.assigned_to_id == user.id:
        actors.add("assignee")

    if not actors & allowed:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    if (
        item.status in {S.ASSIGNED, S.REOPENED}
        and data.status == S.IN_PROGRESS
        and item.accepted_at is None
    ):
        raise HTTPException(status_code=409, detail="Accept the job first")

    if data.status == S.IN_PROGRESS and item.started_at is None:
        item.started_at = datetime.now(timezone.utc)

    item.status = data.status
    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    if data.status == S.IN_PROGRESS:
        customer = db.get(User, saved_item.created_by_id)
        if customer:
            await notify_user_live(
                db=db,
                user=customer,
                title="Technician Started Work",
                body=f"{user.name} has started working on your {saved_item.category.name} request.",
                notif_type="job_started",
                request_id=saved_item.id,
                request_payload=req_payload,
            )

        await notify_all_managers_live(
            db=db,
            title="Job In Progress",
            body=f"{user.name} started Request #{saved_item.id}.",
            notif_type="job_started",
            request_id=saved_item.id,
            request_payload=req_payload,
        )

    return saved_item


def get_assigned_job(db: Session, request_id: int, user: User) -> MaintenanceRequest:
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.assigned_to_id != user.id or item.status not in {S.ASSIGNED, S.REOPENED}:
        raise HTTPException(status_code=409, detail="This job can't be changed now")
    return item


@router.post("/{request_id}/accept", response_model=RequestRead)
async def accept_job(
    request_id: int,
    user: User = Depends(require_roles(UserRole.TECHNICIAN)),
    db: Session = Depends(get_db),
):
    item = get_assigned_job(db, request_id, user)
    if item.accepted_at is not None:
        raise HTTPException(status_code=409, detail="Job already accepted")

    item.accepted_at = datetime.now(timezone.utc)
    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    # 1. Notify the Customer (DB + Live WS + Expo Push)
    customer = db.get(User, saved_item.created_by_id)
    if customer:
        await notify_user_live(
            db=db,
            user=customer,
            title="Technician Accepted Your Booking!",
            body=f"{user.name} has accepted your {saved_item.category.name} request.",
            notif_type="job_accepted",
            request_id=saved_item.id,
            request_payload=req_payload,
        )

    # 2. Notify Web Managers (DB + Live WebSocket Alert)
    await notify_all_managers_live(
        db=db,
        title="Job Accepted",
        body=f"Technician {user.name} accepted Request #{saved_item.id}.",
        notif_type="job_accepted",
        request_id=saved_item.id,
        request_payload=req_payload,
    )

    return saved_item


@router.post("/{request_id}/decline", response_model=RequestRead)
async def decline_job(
    request_id: int,
    data: RequestDecline,
    user: User = Depends(require_roles(UserRole.TECHNICIAN)),
    db: Session = Depends(get_db),
):
    item = get_assigned_job(db, request_id, user)
    if item.accepted_at is not None:
        raise HTTPException(status_code=409, detail="Accepted jobs can't be declined")

    # Record this technician so they aren't re-assigned the same ticket
    declined_list = list(item.declined_by_ids or [])
    if user.id not in declined_list:
        declined_list.append(user.id)
    item.declined_by_ids = declined_list
    item.decline_reason = data.reason

    # Attempt AI auto-reassignment to the next closest available technician
    ai_match = recommend_technician_for_request(
        db, item, exclude_tech_ids=declined_list
    )

    if ai_match.recommended_technician_id is not None:
        item.assigned_to_id = ai_match.recommended_technician_id
        item.status = S.ASSIGNED
        saved_item = save(db, item)
        req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

        new_tech = db.get(User, saved_item.assigned_to_id)
        if new_tech:
            await notify_user_live(
                db=db,
                user=new_tech,
                title="New Job Assigned!",
                body=f"{saved_item.category.name} in {saved_item.address.area_locality}.",
                notif_type="job_assigned",
                request_id=saved_item.id,
                request_payload=req_payload,
            )

        await notify_all_managers_live(
            db=db,
            title="Technician Declined — Auto-Reassigned",
            body=f"{user.name} declined #{saved_item.id} ({data.reason}). Reassigned to {new_tech.name if new_tech else 'next tech'}.",
            notif_type="job_reassigned",
            request_id=saved_item.id,
            request_payload=req_payload,
        )
    else:
        item.assigned_to_id = None
        item.status = S.OPEN
        saved_item = save(db, item)
        req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

        await notify_all_managers_live(
            db=db,
            title="Action Required: Technician Declined!",
            body=f"{user.name} declined #{saved_item.id} ({data.reason}). No other technician available in {saved_item.address.city}.",
            notif_type="job_declined",
            request_id=saved_item.id,
            request_payload=req_payload,
        )

    return saved_item


@router.post("/{request_id}/complete-and-bill", response_model=RequestRead)
async def complete_and_bill_job(
    request_id: int,
    data: CompleteAndBillCreate,
    user: User = Depends(require_roles(UserRole.TECHNICIAN)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.assigned_to_id != user.id:
        raise HTTPException(status_code=403, detail="Not assigned to this job")
    if item.status != S.IN_PROGRESS:
        raise HTTPException(
            status_code=409, detail="Job must be in_progress to close and bill"
        )
    if item.bill is not None:
        raise HTTPException(
            status_code=409, detail="Bill has already been generated for this request"
        )

    extra_snapshots = [
        {"name": e.name, "amount": float(e.amount)} for e in data.extra_items
    ]
    extra_total = sum(
        (Decimal(str(e.amount)) for e in data.extra_items), Decimal("0.00")
    )
    base_amount = Decimal(item.estimated_total)
    final_total = base_amount + extra_total
    already_paid = Decimal(item.advance_paid or "0.00")
    balance_due = max(Decimal("0.00"), final_total - already_paid)

    is_paid = balance_due == Decimal("0.00") or data.collected_on_site
    pay_method = (
        PaymentMethod.ONLINE
        if balance_due == Decimal("0.00")
        else (data.payment_method if data.collected_on_site else None)
    )
    resolved_upi_id = (data.upi_id or "").strip() or settings.merchant_upi_id

    bill = Bill(
        request_id=item.id,
        resident_id=item.created_by_id,
        technician_id=user.id,
        base_amount=base_amount,
        extra_items=extra_snapshots,
        extra_total=extra_total,
        final_total=final_total,
        already_paid=already_paid
        + (balance_due if data.collected_on_site else Decimal("0.00")),
        balance_due=Decimal("0.00") if is_paid else balance_due,
        upi_id=resolved_upi_id,
        transaction_ref=(data.transaction_ref or "").strip() or None,
        work_notes=data.work_notes,
        payment_status=PaymentStatus.PAID if is_paid else PaymentStatus.PENDING,
        payment_method=pay_method,
        paid_at=datetime.now(timezone.utc) if is_paid else None,
    )
    db.add(bill)

    item.status = S.CLOSED
    item.closed_at = datetime.now(timezone.utc)
    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    customer = db.get(User, saved_item.created_by_id)
    if customer:
        msg_body = (
            f"Your {saved_item.category.name} service is closed. Balance due: ₹{balance_due:.2f}. Tap to pay via UPI/QR."
            if balance_due > 0 and not is_paid
            else f"Your {saved_item.category.name} service is completed and settled."
        )
        await notify_user_live(
            db=db,
            user=customer,
            title="Job Completed & Invoice Ready",
            body=msg_body,
            notif_type="job_closed",
            request_id=saved_item.id,
            request_payload=req_payload,
        )

    await notify_all_managers_live(
        db=db,
        title="Job Closed & Billed",
        body=f"{user.name} closed #{saved_item.id}. Final bill: ₹{final_total:.2f}.",
        notif_type="job_closed",
        request_id=saved_item.id,
        request_payload=req_payload,
    )

    return saved_item


@router.post("/{request_id}/reopen", response_model=RequestRead)
async def reopen_closed_request(
    request_id: int,
    data: RequestReopen,
    user: User = Depends(require_roles(UserRole.RESIDENT)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.status != S.CLOSED:
        raise HTTPException(
            status_code=409, detail="Only closed requests can be reopened"
        )

    if item.closed_at:
        closed_at = (
            item.closed_at.replace(tzinfo=timezone.utc)
            if item.closed_at.tzinfo is None
            else item.closed_at
        )
        days_since_close = (datetime.now(timezone.utc) - closed_at).days
        if days_since_close > 7:
            raise HTTPException(
                status_code=400,
                detail="7-day warranty window has expired. Please create a new service request.",
            )

    item.status = S.REOPENED
    item.reopen_reason = data.reason
    item.accepted_at = None
    saved_item = save(db, item)
    req_payload = RequestRead.model_validate(saved_item).model_dump(mode="json")

    if saved_item.assigned_to_id:
        tech = db.get(User, saved_item.assigned_to_id)
        if tech:
            await notify_user_live(
                db=db,
                user=tech,
                title="Warranty Reopen Alert!",
                body=f"Resident reopened #{saved_item.id}: {data.reason}",
                notif_type="job_reopened",
                request_id=saved_item.id,
                request_payload=req_payload,
            )

    await notify_all_managers_live(
        db=db,
        title="Closed Request Reopened",
        body=f"Resident reopened #{saved_item.id}: {data.reason}",
        notif_type="job_reopened",
        request_id=saved_item.id,
        request_payload=req_payload,
    )

    return saved_item
