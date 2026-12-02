export type Role = "resident" | "technician" | "manager";
export type Status = "open" | "assigned" | "in_progress" | "resolved" | "closed" | "cancelled";
export type Priority = "low" | "medium" | "high" | "urgent";
export type Category = "plumbing" | "electrical" | "carpentry" | "appliance" | "cleaning" | "other";

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    unit_id: number | null;
    is_active: boolean;
    created_at: string;
}

export interface Unit {
    id: number;
    building: string;
    flat_number: string;
}

export interface MaintenanceRequest {
    id: number;
    title: string;
    description: string;
    category: Category;
    priority: Priority;
    status: Status;
    unit: Unit;
    created_by_id: number;
    assigned_to_id: number | null;
    accepted_at: string | null;
    decline_reason: string | null;
    created_at: string;
    updated_at: string;
}