export type Role = "resident" | "technician" | "manager";

export type Status =
    | "open"
    | "assigned"
    | "in_progress"
    | "resolved"
    | "closed"
    | "cancelled";

export type Category =
    | "plumbing"
    | "electrical"
    | "carpentry"
    | "appliance"
    | "cleaning"
    | "other";

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    unit_id: number | null;
}

export interface MaintenanceRequest {
    id: number;
    title: string;
    description: string;
    category: Category;
    priority: "low" | "medium" | "high" | "urgent";
    status: Status;
    unit: { id: number; building: string; flat_number: string };
    created_by_id: number;
    assigned_to_id: number | null;
    accepted_at: string | null;
    decline_reason: string | null;
    created_at: string;
}
