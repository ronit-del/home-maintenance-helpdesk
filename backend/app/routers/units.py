from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import Unit, User, UserRole
from app.schemas.unit import UnitCreate, UnitRead

router = APIRouter(prefix="/units", tags=["units"])
manager_only = Depends(require_roles(UserRole.MANAGER))


@router.post(
    "",
    response_model=UnitRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[manager_only],
)
def create_unit(data: UnitCreate, db: Session = Depends(get_db)):
    unit = Unit(**data.model_dump())
    db.add(unit)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unit already exists")

    db.refresh(unit)
    return unit


@router.get("", response_model=list[UnitRead], dependencies=[manager_only])
def list_units(db: Session = Depends(get_db)):
    return db.scalars(select(Unit).order_by(Unit.building, Unit.flat_number)).all()


@router.get("/me", response_model=UnitRead)
def my_unit(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.unit_id is None:
        raise HTTPException(status_code=404, detail="No unit assigned")
    return db.get(Unit, user.unit_id)
