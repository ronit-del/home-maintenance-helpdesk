from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class CallLog(Base):
    __tablename__ = "call_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[int] = mapped_column(
        ForeignKey("maintenance_requests.id", ondelete="CASCADE"), index=True
    )
    caller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    caller_name: Mapped[str] = mapped_column(String(100))
    caller_role: Mapped[str] = mapped_column(String(20))
    receiver_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"), nullable=True, index=True
    )
    call_type: Mapped[str] = mapped_column(
        String(10), default="audio", server_default="audio"
    )  # "audio" | "video"
    status: Mapped[str] = mapped_column(
        String(20), default="initiated"
    )  # "initiated" | "connected" | "completed" | "missed" | "declined"
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    recording_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    ended_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
