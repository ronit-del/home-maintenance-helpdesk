from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    DUMMY_HASH,
    create_access_token,
    hash_password,
    verify_password,
)
from app.core.dependencies import get_current_user
from app.models import User, UserRole
from app.schemas.auth import Token
from app.schemas.user import UserCreate, UserRead

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, db: Session = Depends(get_db)):
    email = data.email.lower()
    duplicate = HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="Email already registered",
    )

    if db.scalar(select(User).where(User.email == email)):
        raise duplicate

    user = User(
        name=data.name,
        email=email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=UserRole.RESIDENT,
        flat_number=data.flat_number,
        building_number=data.building_number,
        area_locality=data.area_locality,
        landmark=data.landmark,
        city=data.city,
        state=data.state,
        country=data.country,
        postal_code=data.postal_code,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # same email registered at the same moment
        db.rollback()
        raise duplicate

    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    # The form field is called "username", but we send the email in it
    user = db.scalar(select(User).where(User.email == form.username.strip().lower()))
    password_hash = user.password_hash if user else DUMMY_HASH
    password_ok = verify_password(form.password, password_hash)

    if user is None or not password_ok or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return Token(access_token=create_access_token(user.id))


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)):
    return user
