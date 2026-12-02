from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import Address, User
from app.schemas.address import AddressCreate, AddressRead

router = APIRouter(prefix="/addresses", tags=["addresses"])


@router.post("", response_model=AddressRead, status_code=status.HTTP_201_CREATED)
def create_address(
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


@router.get("/me", response_model=list[AddressRead])
def my_addresses(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(Address).where(Address.user_id == user.id).order_by(Address.id.desc())
    ).all()


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(
    address_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = db.get(Address, address_id)
    if addr is None or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")

    if user.address_id == addr.id:
        user.address_id = None

    db.delete(addr)
    db.commit()
