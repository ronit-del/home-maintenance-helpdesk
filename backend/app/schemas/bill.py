from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, computed_field
from urllib.parse import quote
from app.core.config import settings
from app.models.bill import PaymentMethod, PaymentStatus


class ExtraChargeItem(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    amount: Decimal = Field(ge=0)


class CompleteAndBillCreate(BaseModel):
    extra_items: list[ExtraChargeItem] = Field(default_factory=list)
    work_notes: str | None = Field(default=None, max_length=2000)
    collected_on_site: bool = False
    payment_method: PaymentMethod | None = None
    upi_id: str | None = Field(default=None, max_length=100)
    transaction_ref: str | None = Field(default=None, max_length=120)


class BillPayOnline(BaseModel):
    payment_method: PaymentMethod = PaymentMethod.UPI_APP
    transaction_ref: str | None = Field(default=None, max_length=120)
    amount_paid: Decimal | None = Field(default=None, gt=0)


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
    upi_id: str | None
    transaction_ref: str | None
    work_notes: str | None
    payment_status: PaymentStatus
    payment_method: PaymentMethod | None
    paid_at: datetime | None
    created_at: datetime

    @computed_field
    @property
    def upi_uri(self) -> str:
        payee_vpa = (self.upi_id or settings.merchant_upi_id).strip()
        payee_name = quote(settings.merchant_upi_name)
        amt = f"{Decimal(self.balance_due):.2f}"
        note = quote(f"Invoice #{self.id} Req #{self.request_id}")
        return f"upi://pay?pa={payee_vpa}&pn={payee_name}&am={amt}&cu=INR&tn={note}"
