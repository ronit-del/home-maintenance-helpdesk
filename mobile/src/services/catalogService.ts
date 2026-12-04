import type { AddressInput, ServiceCategory, MaintenanceRequest, Status } from "@/lib/types";
import { apiClient } from "./api";

export const catalogService = {
    async list(): Promise<ServiceCategory[]> {
        const { data } = await apiClient.get<ServiceCategory[]>("/catalog/get_categories");
        return data;
    },
}