import type { MaintenanceRequest, Priority, Status } from "../lib/types";
import { apiClient } from "./client";

export const requestsApi = {
    async list(limit = 100): Promise<MaintenanceRequest[]> {
        const { data } = await apiClient.get<MaintenanceRequest[]>(`/requests?limit=${limit}`);
        return data;
    },

    async getById(id: string | number): Promise<MaintenanceRequest> {
        const { data } = await apiClient.get<MaintenanceRequest>(`/requests/${id}`);
        return data;
    },

    async assign(id: string | number, technicianId: number): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(`/requests/${id}/assign`, {
            technician_id: technicianId,
        });
        return data;
    },

    async updatePriority(id: string | number, priority: Priority): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(`/requests/${id}/priority`, {
            priority,
        });
        return data;
    },

    async updateStatus(id: string | number, status: Status): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(`/requests/${id}/status`, {
            status,
        });
        return data;
    },

    async aiRecommend(id: string | number) {
        const { data } = await apiClient.get<{
            recommended_technician_id: number | null;
            suggested_priority: Priority;
            summary_reason: string;
            ranked_candidates: { technician_id: number; match_score: number; reason: string }[];
        }>(`/requests/${id}/ai-recommend`);
        return data;
    },
};