import type { Unit } from "../lib/types";
import { apiClient } from "./client";

export const unitsApi = {
    async list(): Promise<Unit[]> {
        const { data } = await apiClient.get<Unit[]>("/units");
        return data;
    },

    async create(payload: { building: string; flat_number: string }): Promise<Unit> {
        const { data } = await apiClient.post<Unit>("/units", payload);
        return data;
    },
};