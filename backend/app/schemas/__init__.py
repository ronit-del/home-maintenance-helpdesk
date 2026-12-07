from app.schemas.address import AddressCreate, AddressRead

from app.schemas.maintenance_request import (
    RequestAssign,
    RequestCreate,
    RequestPriorityUpdate,
    RequestDecline,
    RequestRead,
    RequestStatusUpdate,
)

from app.schemas.service_catalog import (
    AddonCreate,
    AddonUpdate,
    AddonRead,
    CategoryCreate,
    CategoryRead,
    CategorySummary,
    CategoryUpdate,
    SubcategoryCreate,
    SubcategoryUpdate,
    SubcategoryRead,
)

from app.schemas.user import (
    TechnicianCreate,
    TechnicianUpdate,
    UserAddressUpdate,
    UserRead,
    UserRoleUpdate,
)

__all__ = [
    "AddonCreate",
    "AddonRead",
    "AddressCreate",
    "AddressRead",
    "AddonUpdate",
    "CategoryCreate",
    "CategoryRead",
    "CategorySummary",
    "CategoryUpdate",
    "RequestAssign",
    "RequestCreate",
    "RequestPriorityUpdate",
    "RequestDecline",
    "RequestRead",
    "RequestStatusUpdate",
    "SubcategoryCreate",
    "SubcategoryRead",
    "SubcategoryUpdate",
    "TechnicianCreate",
    "TechnicianUpdate",
    "UserAddressUpdate",
    "UserRoleUpdate",
    "UserRead",
]
