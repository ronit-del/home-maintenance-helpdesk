from datetime import datetime
from decimal import Decimal
from enum import Enum

from sqlalchemy import (
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.address import Address


class UserRole(str, Enum):
    RESIDENT = "resident"
    TECHNICIAN = "technician"
    MANAGER = "manager"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(
        SAEnum(
            UserRole,
            native_enum=False,
            length=20,
            values_callable=lambda roles: [r.value for r in roles],
        ),
        default=UserRole.RESIDENT,
    )
    address_id: Mapped[int | None] = mapped_column(
        ForeignKey("addresses.id", name="fk_users_address_id", use_alter=True),
        nullable=True,
    )
    upi_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    rating_avg: Mapped[Decimal] = mapped_column(Numeric(3, 2), default=Decimal("5.00"))
    rating_count: Mapped[int] = mapped_column(Integer, default=0)
    expo_push_token: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    address: Mapped["Address | None"] = relationship(
        "Address",
        foreign_keys=[address_id],
        lazy="selectin",
    )
