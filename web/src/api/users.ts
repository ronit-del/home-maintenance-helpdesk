import type { AddressInput, Role, User } from "../lib/types";
import { apiClient } from "./client";

export interface TechnicianUpdate {
    name: string;
    email: string;
    phone?: string | null;
    password?: string;
    address: AddressInput;
    is_active: boolean;
}

export const usersApi = {
    async list(role?: Role, city?: string): Promise<User[]> {
        const params = new URLSearchParams();
        if (role) params.set("role", role);
        if (city) params.set("city", city);
        const qs = params.toString();
        const { data } = await apiClient.get<User[]>(qs ? `/users?${qs}` : "/users");
        return data;
    },

    async createTechnician(payload: {
        name: string;
        email: string;
        phone?: string | null;
        password: string;
        address: AddressInput;
    }): Promise<User> {
        const { data } = await apiClient.post<User>("/users/technicians", payload);
        return data;
    },

    async updateTechnician(userId: number, payload: TechnicianUpdate): Promise<User> {
        const { data } = await apiClient.patch<User>(
            `/users/technicians/${userId}`,
            payload,
        );
        return data;
    },

    async updateAddress(userId: number, addressId: number | null): Promise<User> {
        const { data } = await apiClient.patch<User>(`/users/${userId}/address`, {
            address_id: addressId,
        });
        return data;
    },

    async updateRole(userId: number, role: Role): Promise<User> {
        const { data } = await apiClient.patch<User>(`/users/${userId}/role`, { role });
        return data;
    },
};