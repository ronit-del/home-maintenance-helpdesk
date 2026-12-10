from app.schemas.address import AddressCreate, AddressRead

from app.schemas.ai_chat import (
    AIChatMessageRead,
    AIChatSend,
    GeminiChatStructuredOutput,
)


from app.schemas.bill import (
    BillPayOnline,
    BillRead,
    CompleteAndBillCreate,
    ExtraChargeItem,
)

from app.schemas.call_log import (
    CallInitiate,
    CallComplete,
    CallLogRead,
)

from app.schemas.maintenance_request import (
    RequestAssign,
    RequestCreate,
    RequestPriorityUpdate,
    RequestDecline,
    RequestRead,
    RequestStatusUpdate,
)

from app.schemas.message import MessageCreate, MessageRead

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
    "AIChatMessageRead",
    "AIChatSend",
    "BillPayOnline",
    "BillRead",
    "CompleteAndBillCreate",
    "ExtraChargeItem",
    "CategoryCreate",
    "CategoryRead",
    "CategorySummary",
    "CategoryUpdate",
    "CallInitiate",
    "CallComplete",
    "CallLogRead",
    "GeminiChatStructuredOutput",
    "MessageCreate",
    "MessageRead",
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
