from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.models.service_catalog import PricingType

NameStr = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)
]
DescStr = Annotated[
    str | None, StringConstraints(strip_whitespace=True, max_length=1000)
]


# --- Add-ons ---
class AddonCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: int
    subcategory_id: int | None = None
    name: NameStr
    description: DescStr = None
    price: Decimal = Field(ge=0, decimal_places=2)
    is_active: bool = True


class AddonUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subcategory_id: int | None = None
    name: NameStr | None = None
    description: DescStr = None
    price: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    is_active: bool | None = None


class AddonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    subcategory_id: int | None
    name: str
    description: str | None
    price: Decimal
    is_active: bool


# --- Subcategories ---
class SubcategoryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: int
    name: NameStr
    description: DescStr = None
    base_price: Decimal = Field(ge=0, decimal_places=2)
    pricing_type: PricingType = PricingType.FIXED
    unit_label: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)
    ] = "service"
    min_quantity: int = Field(default=1, ge=1, le=100)
    sort_order: int = 0
    is_active: bool = True


class SubcategoryUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: NameStr | None = None
    description: DescStr = None
    base_price: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    pricing_type: PricingType | None = None
    unit_label: Annotated[
        str | None,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=40),
    ] = None
    min_quantity: int | None = Field(default=None, ge=1, le=100)
    sort_order: int | None = None
    is_active: bool | None = None


class SubcategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    name: str
    description: str | None
    base_price: Decimal
    pricing_type: PricingType
    unit_label: str
    min_quantity: int
    sort_order: int
    is_active: bool


# --- Categories ---
class CategoryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: NameStr
    description: DescStr = None
    icon: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)
    ] = "wrench"
    sort_order: int = 0
    is_active: bool = True


class CategoryUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: NameStr | None = None
    description: DescStr = None
    icon: Annotated[
        str | None,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=50),
    ] = None
    sort_order: int | None = None
    is_active: bool | None = None


class CategorySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str | None
    icon: str


class CategoryRead(CategorySummary):
    sort_order: int
    is_active: bool
    subcategories: list[SubcategoryRead] = []
    addons: list[AddonRead] = []
