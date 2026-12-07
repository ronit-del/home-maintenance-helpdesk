from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import *
from app.schemas import *

router = APIRouter(prefix="/addresses", tags=["addresses"])


@router.get("/me", response_model=list[AddressRead])
def list_my_addresses(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Address).where(Address.user_id == user.id).order_by(Address.id.desc())
    ).all()


@router.post("", response_model=AddressRead, status_code=status.HTTP_201_CREATED)
def create_my_address(
    data: AddressCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = Address(**data.model_dump(), user_id=user.id)
    db.add(addr)
    db.flush()

    if user.address_id is None:
        user.address_id = addr.id

    db.commit()
    db.refresh(addr)
    return addr


@router.patch("/{address_id}", response_model=AddressRead)
def update_my_address(
    address_id: int,
    data: AddressCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = db.get(Address, address_id)
    if addr is None or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")

    for field, value in data.model_dump().items():
        setattr(addr, field, value)

    db.commit()
    db.refresh(addr)
    return addr


@router.patch("/{address_id}/default", response_model=AddressRead)
def set_default_address(
    address_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = db.get(Address, address_id)
    if addr is None or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")

    user.address_id = addr.id
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_address(
    address_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = db.get(Address, address_id)
    if addr is None or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")

    # Prevent deleting an address currently referenced by existing requests
    in_use = db.scalar(
        select(MaintenanceRequest.id).where(MaintenanceRequest.address_id == address_id)
    )
    if in_use:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an address linked to existing service bookings",
        )

    if user.address_id == address_id:
        next_addr = db.scalar(
            select(Address)
            .where(Address.user_id == user.id, Address.id != address_id)
            .order_by(Address.id.desc())
        )
        user.address_id = next_addr.id if next_addr else None

    db.delete(addr)
    db.commit()
