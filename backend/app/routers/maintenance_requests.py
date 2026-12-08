from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import *
from app.schemas import *
from decimal import Decimal
from app.services import *

router = APIRouter(prefix="/requests", tags=["maintenance requests"])

S = RequestStatus

# (current status, new status): who can make the change
TRANSITIONS = {
    (S.OPEN, S.CANCELLED): {"creator", "manager"},
    (S.ASSIGNED, S.IN_PROGRESS): {"assignee"},
    (S.ASSIGNED, S.CANCELLED): {"manager"},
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

    item = MaintenanceRequest(
        title=data.title,
        description=data.description,
        category_id=category.id,
        subcategory_id=subcategory.id if subcategory else None,
        quantity=data.quantity,
        selected_addons=addon_snapshots,
        estimated_total=base_total + addons_total,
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

    # Notify Assigned Technician
    if saved_item.assigned_to_id:
        tech = db.get(User, saved_item.assigned_to_id)
        if tech:
            notify_user_live(
                db=db,
                user=tech,
                title="New Job Assigned!",
                body=f"{saved_item.category.name} in {saved_item.address.area_locality}. Tap to accept or decline.",
                notif_type="job_assigned",
                request_id=saved_item.id,
            )

    # Notify Web Managers
    notify_all_managers_live(
        db=db,
        title="New Service Request",
        body=f"#{saved_item.id} ({saved_item.category.name}) created by {user.name}.",
        notif_type="request_created",
        request_id=saved_item.id,
    )

    await ws_manager.broadcast_to_managers(
        {
            "event": "new_request",
            "request_id": saved_item.id,
            "title": "New Service Request",
            "body": f"#{saved_item.id} {saved_item.title}",
        }
    )

    return saved_item


@router.get("", response_model=list[RequestRead])
def list_requests(
    status_filter: RequestStatus | None = Query(None, alias="status"),
    limit: int = Query(20, ge=1, le=100),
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
def assign_request(
    request_id: int,
    data: RequestAssign,
    user: User = Depends(require_roles(UserRole.MANAGER)),
    db: Session = Depends(get_db),
):
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.status not in {S.OPEN, S.ASSIGNED, S.IN_PROGRESS}:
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
    item.accepted_at = None  # the new technician must accept
    item.decline_reason = None
    return save(db, item)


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
def update_status(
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
        item.status == S.ASSIGNED
        and data.status == S.IN_PROGRESS
        and item.accepted_at is None
    ):
        raise HTTPException(status_code=409, detail="Accept the job first")

    item.status = data.status
    return save(db, item)


def get_assigned_job(db: Session, request_id: int, user: User) -> MaintenanceRequest:
    item = get_request_or_404(db, request_id, user, lock=True)
    if item.assigned_to_id != user.id or item.status != S.ASSIGNED:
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

    # 1. Notify the Customer (DB + Expo Push)
    customer = db.get(User, saved_item.created_by_id)
    if customer:
        notify_user_live(
            db=db,
            user=customer,
            title="Technician Accepted Your Booking!",
            body=f"{user.name} has accepted your {saved_item.category.name} request.",
            notif_type="job_accepted",
            request_id=saved_item.id,
        )

    # 2. Notify Web Managers (DB + Live WebSocket Alert)
    notify_all_managers_live(
        db=db,
        title="Job Accepted",
        body=f"Technician {user.name} accepted Request #{saved_item.id}.",
        notif_type="job_accepted",
        request_id=saved_item.id,
    )
    await ws_manager.broadcast_to_managers(
        {
            "event": "job_accepted",
            "request_id": saved_item.id,
            "title": "Job Accepted",
            "body": f"{user.name} accepted Request #{saved_item.id}",
        }
    )

    return saved_item


@router.post("/{request_id}/decline", response_model=RequestRead)
async def decline_job(
    request_id: int,
    data: RequestDecline,
    user: User = Depends(require_roles(UserRole.TECHNICIAN)),
    db: Session = Depends(get_db),
):
    print(user.id, "item", request_id)
    item = get_assigned_job(db, request_id, user)
    print(user.id, "item", item.accepted_at)
    if item.accepted_at is not None:
        raise HTTPException(status_code=409, detail="Accepted jobs can't be declined")

    item.assigned_to_id = None
    item.status = S.OPEN
    item.decline_reason = data.reason
    saved_item = save(db, item)

    # 1. Notify the Customer (DB + Expo Push)
    customer = db.get(User, saved_item.created_by_id)
    if customer:
        notify_user_live(
            db=db,
            user=customer,
            title="Reassigning Your Technician",
            body=f"We are assigning another specialist for your {saved_item.category.name} request.",
            notif_type="job_declined",
            request_id=saved_item.id,
        )

    # 2. Alert Web Managers Immediately (DB + Live WebSocket Alert)
    notify_all_managers_live(
        db=db,
        title="Technician Declined Request!",
        body=f"{user.name} declined #{saved_item.id}. Reason: {data.reason}",
        notif_type="job_declined",
        request_id=saved_item.id,
    )

    await ws_manager.broadcast_to_managers(
        {
            "event": "job_declined",
            "request_id": saved_item.id,
            "title": "Technician Declined!",
            "body": f"{user.name} declined #{saved_item.id}: {data.reason}",
        }
    )

    return saved_item
