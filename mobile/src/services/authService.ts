import type { AddressInput, User } from "@/lib/types";
import { apiClient } from "./api";

export const authService = {
    async login(
        email: string,
        password: string,
    ): Promise<{ access_token: string }> {
        const form = new URLSearchParams({ username: email.trim(), password });
        const { data } = await apiClient.post<{ access_token: string }>(
            "/auth/login",
            form,
        );
        return data;
    },

    async register(
        name: string,
        email: string,
        password: string,
        address?: AddressInput,
    ): Promise<User> {
        const payload = {
            name: name.trim(),
            email: email.trim(),
            password,
            ...(address ? { address } : {}),
        };

        const { data } = await apiClient.post<User>("/auth/register", payload);
        return data;
    },

    async getMe(): Promise<User> {
        const { data } = await apiClient.get<User>("/auth/me");
        return data;
    },
};
