export type Role = "resident" | "technician" | "manager";
export type PricingType = "fixed" | "hourly" | "per_room" | "per_sqft";

export type Status =
    | "open"
    | "assigned"
    | "in_progress"
    | "resolved"
    | "closed"
    | "cancelled";

export interface AddressInput {
    label?: string | null;
    flat_number?: string | null;
    building_number?: string | null;
    area_locality: string;
    landmark?: string | null;
    city: string;
    state: string;
    country: string;
    postal_code: string;
}

export interface Address extends AddressInput {
    id: number;
}

export interface User {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    role: Role;
    address_id: number | null;
    address: Address | null;
}

export interface Subcategory {
    id: number;
    category_id: number;
    name: string;
    description: string | null;
    base_price: string;
    pricing_type: PricingType;
    unit_label: string;
    min_quantity: number;
    sort_order: number;
    is_active: boolean;
}

export interface ServiceAddon {
    id: number;
    category_id: number;
    subcategory_id: number | null;
    name: string;
    description: string | null;
    price: string;
    is_active: boolean;
}

export interface ServiceCategory {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    icon: string;
    sort_order: number;
    is_active: boolean;
    subcategories: Subcategory[];
    addons: ServiceAddon[];
}

export interface SelectedAddonSnapshot {
    id: number;
    name: string;
    price: string | number;
}

export interface MaintenanceRequest {
    id: number;
    title: string;
    description: string;
    category_id: number;
    category: Pick<
        ServiceCategory,
        "id" | "name" | "slug" | "description" | "icon"
    >;
    subcategory_id: number | null;
    subcategory: Subcategory | null;
    quantity: number;
    selected_addons: SelectedAddonSnapshot[];
    estimated_total: string | number;
    priority: "low" | "medium" | "high" | "urgent";
    status: Status;
    contact_phone?: string | null;
    address_id: number;
    address: Address;
    created_by_id: number;
    assigned_to_id: number | null;
    accepted_at: string | null;
    decline_reason: string | null;
    scheduled_date?: string | null;
    scheduled_slot?: string | null;
    payment_method?: string | null;
    payment_status?: string;
    created_at: string;
}

export function formatAddress(a?: Partial<Address> | null): string {
    if (!a) return "";
    return [
        a.flat_number && `Flat ${a.flat_number}`,
        a.building_number,
        a.area_locality,
        a.landmark && `Near ${a.landmark}`,
        a.city,
        a.state && a.postal_code
            ? `${a.state} - ${a.postal_code}`
            : a.state || a.postal_code,
        a.country,
    ]
        .filter(Boolean)
        .join(", ");
}

export function formatCurrency(amount: string | number): string {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return `₹${(Number.isNaN(num) ? 0 : num).toFixed(0)}`;
}
