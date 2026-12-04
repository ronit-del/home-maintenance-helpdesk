from datetime import datetime
from decimal import Decimal
from enum import Enum

from sqlalchemy import (
    JSON,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.address import Address
from app.models.service_catalog import Category, Subcategory


class RequestPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class RequestStatus(str, Enum):
    OPEN = "open"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"
    CANCELLED = "cancelled"


def enum_column(enum_class: type[Enum]) -> SAEnum:
    return SAEnum(
        enum_class,
        native_enum=False,
        length=20,
        values_callable=lambda items: [item.value for item in items],
    )


class MaintenanceRequest(Base):
    __tablename__ = "maintenance_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(150))
    description: Mapped[str] = mapped_column(Text)

    # Dynamic Category, Subcategory & Pricing Snapshot
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), index=True)
    subcategory_id: Mapped[int | None] = mapped_column(
        ForeignKey("subcategories.id"), index=True
    )
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    selected_addons: Mapped[list[dict]] = mapped_column(JSON, default=list)
    estimated_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0)

    priority: Mapped[RequestPriority] = mapped_column(
        enum_column(RequestPriority), default=RequestPriority.MEDIUM
    )
    status: Mapped[RequestStatus] = mapped_column(
        enum_column(RequestStatus), default=RequestStatus.OPEN, index=True
    )
    contact_phone: Mapped[str | None] = mapped_column(String(20))
    address_id: Mapped[int] = mapped_column(ForeignKey("addresses.id"), index=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    assigned_to_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"), index=True
    )
    scheduled_date: Mapped[str | None] = mapped_column(String(20))  # e.g. "2026-12-06"
    scheduled_slot: Mapped[str | None] = mapped_column(String(30))  # e.g. "10:00 AM"
    payment_method: Mapped[str | None] = mapped_column(String(50))  # e.g. "UPI", "Card"
    payment_status: Mapped[str] = mapped_column(String(20), default="paid")
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    decline_reason: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    address: Mapped[Address] = relationship(lazy="selectin")
    category: Mapped[Category] = relationship(lazy="selectin")
    subcategory: Mapped[Subcategory | None] = relationship(lazy="selectin")
