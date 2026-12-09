import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import (
    DUMMY_HASH,
    create_access_token,
    hash_password,
    verify_password,
)
from app.models import Address, User, UserRole
from app.schemas.auth import Token
from app.schemas.user import UserCreate, UserRead

router = APIRouter(prefix="/auth", tags=["auth"])

_ATTEMPTS: dict[str, list[float]] = defaultdict(list)


def check_rate_limit(
    key: str, max_requests: int = 10, window_seconds: int = 60
) -> None:
    now = time.monotonic()
    recent = [t for t in _ATTEMPTS[key] if now - t < window_seconds]
    if len(recent) >= max_requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many authentication attempts. Please try again in a minute.",
        )
    recent.append(now)
    _ATTEMPTS[key] = recent


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"register:{client_ip}", max_requests=5, window_seconds=60)

    email = data.email.lower()
    duplicate = HTTPException(
        status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
    )

    if db.scalar(select(User).where(User.email == email)):
        raise duplicate

    user = User(
        name=data.name,
        email=email,
        phone=getattr(data, "phone", None),
        password_hash=hash_password(data.password),
        role=UserRole.RESIDENT,
    )
    db.add(user)
    try:
        if data.address is not None:
            db.flush()
            address = Address(**data.address.model_dump(), user_id=user.id)
            db.add(address)
            db.flush()
            user.address_id = address.id
        db.commit()
    except IntegrityError:  # same email registered at the same moment
        db.rollback()
        raise duplicate

    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"login:{client_ip}", max_requests=10, window_seconds=60)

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
