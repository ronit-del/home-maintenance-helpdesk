from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field
from app.models.bill import PaymentMethod, PaymentStatus


class ExtraChargeItem(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    amount: Decimal = Field(ge=0)


class CompleteAndBillCreate(BaseModel):
    extra_items: list[ExtraChargeItem] = Field(default_factory=list)
    work_notes: str | None = Field(default=None, max_length=2000)
    collected_on_site: bool = False
    payment_method: PaymentMethod | None = None


class BillPayOnline(BaseModel):
    transaction_ref: str | None = None


class BillRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_id: int
    resident_id: int
    technician_id: int
    base_amount: Decimal
    extra_items: list[dict]
    extra_total: Decimal
    final_total: Decimal
    already_paid: Decimal
    balance_due: Decimal
    work_notes: str | None
    payment_status: PaymentStatus
    payment_method: PaymentMethod | None
    paid_at: datetime | None
    created_at: datetime
