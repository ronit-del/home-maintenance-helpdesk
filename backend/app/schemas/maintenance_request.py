from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.models import RequestPriority, RequestStatus
from app.schemas.address import AddressCreate, AddressRead
from app.schemas.bill import BillRead
from app.schemas.service_catalog import CategorySummary, SubcategoryRead


class SelectedAddonSnapshot(BaseModel):
    id: int
    name: str
    price: Decimal


class RequestReopen(BaseModel):
    reason: str = Field(min_length=5, max_length=1000)


class RequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=150)
    ]
    description: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=10, max_length=2000)
    ]
    category_id: int
    subcategory_id: int | None = None
    quantity: int = Field(default=1, ge=1, le=500)
    addon_ids: list[int] = Field(default_factory=list)
    contact_phone: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=20)
    ] = None
    address_id: int | None = None
    address: AddressCreate | None = None
    scheduled_date: str | None = None
    scheduled_slot: str | None = None
    payment_method: str | None = None
    advance_paid: Decimal = Field(default=Decimal("0.00"), ge=0)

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
    category_id: int
    category: CategorySummary
    subcategory_id: int | None
    subcategory: SubcategoryRead | None
    quantity: int
    selected_addons: list[SelectedAddonSnapshot]
    estimated_total: Decimal
    priority: RequestPriority
    status: RequestStatus
    contact_phone: str | None
    address_id: int
    address: AddressRead
    bill: BillRead | None = None
    started_at: datetime | None = None
    closed_at: datetime | None = None
    advance_paid: Decimal = Decimal("0.00")
    scheduled_date: str | None = None
    scheduled_slot: str | None = None
    payment_method: str | None = None
    reopen_reason: str | None = None
    created_by_id: int
    assigned_to_id: int | None
    accepted_at: datetime | None
    decline_reason: str | None
    created_at: datetime
    updated_at: datetime
