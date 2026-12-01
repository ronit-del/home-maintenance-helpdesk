from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints


class UnitCreate(BaseModel):
    building: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True, to_upper=True, min_length=1, max_length=50
        ),
    ]
    flat_number: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True, to_upper=True, min_length=1, max_length=20
        ),
    ]


class UnitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    building: str
    flat_number: str
