import type { Role, User } from "../lib/types";
import { apiClient } from "./client";

export const usersApi = {
    async list(role?: Role): Promise<User[]> {
        const url = role ? `/users?role=${role}` : "/users";
        const { data } = await apiClient.get<User[]>(url);
        return data;
    },

    async createTechnician(payload: {
        name: string;
        email: string;
        password: string;
    }): Promise<User> {
        const { data } = await apiClient.post<User>("/users/technicians", payload);
        return data;
    },

    async assignUnit(userId: number, unitId: number | null): Promise<User> {
        const { data } = await apiClient.patch<User>(`/users/${userId}/unit`, {
            unit_id: unitId,
        });
        return data;
    },

    async updateRole(userId: number, role: Role): Promise<User> {
        const { data } = await apiClient.patch<User>(`/users/${userId}/role`, { role });
        return data;
    },
};