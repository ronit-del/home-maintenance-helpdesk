from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class MessageCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    body: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]
    attachment_url: str | None = Field(default=None, max_length=500)


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    request_id: int
    sender_id: int
    sender_name: int
    sender_role: int
    body: str
    attachment_url: str | None = None
    is_read: bool
    created_at: datetime
