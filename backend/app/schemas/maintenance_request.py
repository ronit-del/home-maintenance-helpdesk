from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator

from app.models import RequestCategory, RequestPriority, RequestStatus
from app.schemas.address import AddressCreate, AddressRead


class RequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=150)
    ]
    description: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=10, max_length=2000)
    ]
    category: RequestCategory
    contact_phone: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=20)
    ] = None
    address_id: int | None = None
    address: AddressCreate | None = None

    @model_validator(mode="after")
    def check_address_provided(self):
        if self.address_id is None and self.address is None:
            raise ValueError("Provide either address_id or a new address")
        return self


class RequestAssign(BaseModel):
    technician_id: int


class RequestPriorityUpdate(BaseModel):
    priority: RequestPriority


class RequestStatusUpdate(BaseModel):
    status: RequestStatus


class RequestDecline(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=300)
    ]


class RequestRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: RequestCategory
    priority: RequestPriority
    status: RequestStatus
    contact_phone: str | None
    address_id: int
    address: AddressRead
    created_by_id: int
    assigned_to_id: int | None
    accepted_at: datetime | None
    decline_reason: str | None
    created_at: datetime
    updated_at: datetime
