from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.core.security import hash_password
from app.models import *
from app.schemas import *

router = APIRouter(prefix="/users", tags=["users"])
require_manager = require_roles(UserRole.MANAGER)


def get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("", response_model=list[UserRead], dependencies=[Depends(require_manager)])
def list_users(
    role: UserRole | None = Query(None),
    city: str | None = Query(None),
    db: Session = Depends(get_db),
):
    query = select(User).order_by(User.id)
    if role:
        query = query.where(User.role == role)
    if city:
        query = query.join(Address, User.address_id == Address.id).where(
            Address.city.ilike(city.strip())
        )
    return db.scalars(query).all()


@router.post(
    "/technicians",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_manager)],
)
def create_technician(data: TechnicianCreate, db: Session = Depends(get_db)):
    email = data.email.lower()
    duplicate = HTTPException(status_code=409, detail="Email already registered")

    if db.scalar(select(User).where(User.email == email)):
        raise duplicate

    technician = User(
        name=data.name,
        email=email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=UserRole.TECHNICIAN,
        is_active=True,
    )
    db.add(technician)
    try:
        db.flush()
        addr = Address(**data.address.model_dump(), user_id=technician.id)
        db.add(addr)
        db.flush()
        technician.address_id = addr.id
        db.commit()
    except IntegrityError:
        db.rollback()
        raise duplicate

    db.refresh(technician)
    return technician


@router.patch(
    "/technicians/{user_id}",
    response_model=UserRead,
    dependencies=[Depends(require_manager)],
)
def update_technician(
    user_id: int, data: TechnicianUpdate, db: Session = Depends(get_db)
):
    technician = get_user_or_404(db, user_id)
    if technician.role != UserRole.TECHNICIAN:
        raise HTTPException(status_code=404, detail="Technician not found")

    updates = data.model_dump(exclude_unset=True)
    if any(
        field in updates and updates[field] is None
        for field in ("name", "email", "is_active")
    ):
        raise HTTPException(status_code=422, detail="Invalid technician details")

    email = updates.get("email")
    if email is not None:
        email = email.lower()
        duplicate = db.scalar(
            select(User).where(User.email == email, User.id != technician.id)
        )
        if duplicate:
            raise HTTPException(status_code=409, detail="Email already registered")
        technician.email = email

    for field in ("name", "phone", "is_active"):
        if field in updates:
            setattr(technician, field, updates[field])

    password = updates.get("password")
    if password:
        technician.password_hash = hash_password(password)

    if "address" in updates and updates["address"] is not None:
        address_data = updates["address"]
        address = (
            db.get(Address, technician.address_id)
            if technician.address_id is not None
            else None
        )

        if address is None or address.user_id != technician.id:
            address = Address(**address_data, user_id=technician.id)
            db.add(address)
            db.flush()
            technician.address_id = address.id
        else:
            for field, value in address_data.items():
                setattr(address, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already registered")

    db.refresh(technician)
    return technician


@router.patch(
    "/{user_id}/address",
    response_model=UserRead,
    dependencies=[Depends(require_manager)],
)
def update_user_address(
    user_id: int, data: UserAddressUpdate, db: Session = Depends(get_db)
):
    user = get_user_or_404(db, user_id)
    if data.address_id is not None and db.get(Address, data.address_id) is None:
        raise HTTPException(status_code=404, detail="Address not found")

    user.address_id = data.address_id
    db.commit()
    db.refresh(user)
    return user


@router.patch("/{user_id}/role", response_model=UserRead)
def update_role(
    user_id: int,
    data: UserRoleUpdate,
    manager: User = Depends(require_manager),
    db: Session = Depends(get_db),
):
    if user_id == manager.id:
        raise HTTPException(status_code=400, detail="You can't change your own role")

    user = get_user_or_404(db, user_id)
    user.role = data.role
    db.commit()
    db.refresh(user)
    return user
