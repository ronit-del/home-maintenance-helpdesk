from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Unit(Base):
    __tablename__ = "units"
    __table_args__ = (UniqueConstraint("building", "flat_number"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    building: Mapped[str] = mapped_column(String(50))
    flat_number: Mapped[str] = mapped_column(String(20))
