from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from sqlalchemy.exc import IntegrityError

from app.core.security import hash_password

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import Unit, User, UserRole
from app.schemas.user import *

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
    db: Session = Depends(get_db),
):
    query = select(User).order_by(User.id)
    if role:
        query = query.where(User.role == role)
    return db.scalars(query).all()


@router.patch(
    "/{user_id}/unit",
    response_model=UserRead,
    dependencies=[Depends(require_manager)],
)
def update_unit(user_id: int, data: UserUnitUpdate, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    if data.unit_id is not None and db.get(Unit, data.unit_id) is None:
        raise HTTPException(status_code=404, detail="Unit not found")

    user.unit_id = data.unit_id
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
        password_hash=hash_password(data.password),
        role=UserRole.TECHNICIAN,
    )
    db.add(technician)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise duplicate

    db.refresh(technician)
    return technician
