export type Role = "resident" | "technician" | "manager";
export type Status = "open" | "assigned" | "in_progress" | "resolved" | "closed" | "cancelled";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Category = "plumbing" | "electrical" | "carpentry" | "appliance" | "cleaning" | "other";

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
    is_active: boolean;
    created_at: string;
}

export interface MaintenanceRequest {
    id: number;
    title: string;
    description: string;
    category: Category;
    priority: Priority;
    status: Status;
    contact_phone?: string | null;
    address_id: number;
    address: Address;
    created_by_id: number;
    assigned_to_id: number | null;
    accepted_at: string | null;
    decline_reason: string | null;
    created_at: string;
    updated_at: string;
}

export function formatAddress(a?: Partial<Address> | null): string {
    if (!a) return "";
    return [
        a.flat_number && `Flat ${a.flat_number}`,
        a.building_number,
        a.area_locality,
        a.landmark && `Near ${a.landmark}`,
        a.city,
        a.state && a.postal_code ? `${a.state} - ${a.postal_code}` : a.state || a.postal_code,
        a.country,
    ]
        .filter(Boolean)
        .join(", ");
}