from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class AIChatSend(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)
    ]


class GeminiChatStructuredOutput(BaseModel):
    reply: str = Field(
        description="Helpful, concise, safe response tailored to the user's requests, bills, or maintenance question."
    )
    suggested_category_slug: str | None = Field(
        default=None,
        description="Matching catalog category slug if the user needs to book a technician, otherwise null.",
    )
    suggested_title: str | None = Field(
        default=None,
        description="Short 3-6 word booking title if suggesting a new service request, otherwise null.",
    )


class AIChatMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    suggested_category_slug: str | None = None
    suggested_title: str | None = None
    created_at: datetime
