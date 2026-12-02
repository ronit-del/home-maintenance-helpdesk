from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from app.models import RequestCategory, RequestPriority, RequestStatus
from app.schemas.unit import UnitRead


class RequestCreate(BaseModel):
    # Rejects fields such as "status" or "unit_id"
    model_config = ConfigDict(extra="forbid")

    title: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=150)
    ]
    description: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=10, max_length=2000)
    ]
    category: RequestCategory


class RequestAssign(BaseModel):
    technician_id: int


class RequestPriorityUpdate(BaseModel):
    priority: RequestPriority


class RequestDecline(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=300)
    ]


class RequestStatusUpdate(BaseModel):
    status: RequestStatus


class RequestRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: RequestCategory
    priority: RequestPriority
    status: RequestStatus
    unit: UnitRead
    created_by_id: int
    assigned_to_id: int | None
    accepted_at: datetime | None
    decline_reason: str | None
    created_at: datetime
    updated_at: datetime
