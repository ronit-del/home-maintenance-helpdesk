import type { User } from "../lib/types";
import { apiClient } from "./client";

export const authApi = {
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

    async getMe(): Promise<User> {
        const { data } = await apiClient.get<User>("/auth/me");
        return data;
    },
};
