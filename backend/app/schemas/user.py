from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

from app.models import UserRole


class UserCreate(BaseModel):
    # Rejects extra fields such as "role" or "unit_id"
    model_config = ConfigDict(extra="forbid")

    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ]
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: UserRole
    unit_id: int | None
    is_active: bool
    created_at: datetime


class UserUnitUpdate(BaseModel):
    unit_id: int | None  # null removes the flat


class UserRoleUpdate(BaseModel):
    role: UserRole


class TechnicianCreate(UserCreate):
    pass
