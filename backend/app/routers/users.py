from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import Unit, User, UserRole
from app.schemas.user import UserRead, UserRoleUpdate, UserUnitUpdate

router = APIRouter(prefix="/users", tags=["users"])
require_manager = require_roles(UserRole.MANAGER)


def get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("", response_model=list[UserRead], dependencies=[Depends(require_manager)])
def list_users(db: Session = Depends(get_db)):
    return db.scalars(select(User).order_by(User.id)).all()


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
