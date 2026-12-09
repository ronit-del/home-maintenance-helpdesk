from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

from app.models import UserRole
from app.schemas.address import AddressCreate, AddressRead


class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ]
    email: EmailStr = Field(max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    password: str = Field(min_length=8, max_length=128)
    address: AddressCreate | None = None


class TechnicianCreate(UserCreate):
    address: AddressCreate  # Required for technicians so manager knows their service city/area


class TechnicianUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: (
        Annotated[
            str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
        ]
        | None
    ) = None
    email: EmailStr | None = Field(default=None, max_length=255)
    phone: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=20)
    ] = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    address: AddressCreate | None = None
    is_active: bool | None = None


class UserAddressUpdate(BaseModel):
    address_id: int | None


class UserRoleUpdate(BaseModel):
    role: UserRole


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str | None = None
    role: UserRole
    address_id: int | None = None
    address: AddressRead | None = None
    upi_id: str | None = None
    rating_avg: Decimal = Decimal("5.00")
    rating_count: int = 0
    is_active: bool
    created_at: datetime
