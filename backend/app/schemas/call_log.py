from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CallInitiate(BaseModel):
    receiver_id: int | None = None
    call_type: str = Field(default="audio", pattern="^(audio|video)$")


class CallComplete(BaseModel):
    status: str = Field(default="completed", pattern="^(completed|missed|declined)$")
    duration_seconds: int = Field(default=0, ge=0)


class CallLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_id: int
    caller_id: int
    caller_name: str
    caller_role: str
    receiver_id: int | None = None
    call_type: str = "audio"
    status: str
    duration_seconds: int
    recording_url: str | None = None
    started_at: datetime
    ended_at: datetime | None = None
