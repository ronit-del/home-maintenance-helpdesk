from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints


class AddressCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    label: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=50)
    ] = None
    flat_number: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=50)
    ] = None
    building_number: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=100)
    ] = None
    area_locality: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)
    ]
    landmark: Annotated[
        str | None, StringConstraints(strip_whitespace=True, max_length=150)
    ] = None
    city: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ]
    state: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ]
    country: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ] = "India"
    postal_code: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=4, max_length=20)
    ]


class AddressRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    label: str | None
    flat_number: str | None
    building_number: str | None
    area_locality: str
    landmark: str | None
    city: str
    state: str
    country: str
    postal_code: str
