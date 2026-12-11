import type {
    MaintenanceRequest,
    Priority,
    RequestMessage,
    Status,
} from "../lib/types";
import { apiClient } from "./client";

interface CallLog {
    id: number;
    caller_name: string;
    caller_role: string;
    call_type: string;
    status: string;
    duration_seconds: number;
    recording_url: string | null;
    started_at: string;
}

const REQUEST_API = "/requests";

export const requestsApi = {
    async list(limit = 100): Promise<MaintenanceRequest[]> {
        const { data } = await apiClient.get<MaintenanceRequest[]>(
            `${REQUEST_API}?limit=${limit}`,
        );
        return data;
    },

    async getById(id: string | number): Promise<MaintenanceRequest> {
        const { data } = await apiClient.get<MaintenanceRequest>(
            `${REQUEST_API}/${id}`,
        );
        return data;
    },

    async assign(
        id: string | number,
        technicianId: number,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(
            `${REQUEST_API}/${id}/assign`,
            {
                technician_id: technicianId,
            },
        );
        return data;
    },

    async updatePriority(
        id: string | number,
        priority: Priority,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(
            `${REQUEST_API}/${id}/priority`,
            {
                priority,
            },
        );
        return data;
    },

    async updateStatus(
        id: string | number,
        status: Status,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(
            `${REQUEST_API}/${id}/status`,
            {
                status,
            },
        );
        return data;
    },

    async aiRecommend(id: string | number) {
        const { data } = await apiClient.get<{
            recommended_technician_id: number | null;
            suggested_priority: Priority;
            summary_reason: string;
            ranked_candidates: {
                technician_id: number;
                match_score: number;
                reason: string;
            }[];
        }>(`${REQUEST_API}/${id}/ai-recommend`);
        return data;
    },

    async messageList(requestId: number | string): Promise<RequestMessage[]> {
        const { data } = await apiClient.get<RequestMessage[]>(
            `${REQUEST_API}/${requestId}/messages/get_request_messages`,
        );
        return data;
    },

    async sendMessage(
        requestId: number | string,
        body: string,
    ): Promise<RequestMessage> {
        const { data } = await apiClient.post<RequestMessage>(
            `${REQUEST_API}/${requestId}/messages/send_request_message`,
            { body },
        );
        return data;
    },

    async getCalls(requestId: number): Promise<CallLog[]> {
        const { data } = await apiClient.get<CallLog[]>(`${REQUEST_API}/${requestId}/calls`);
        return data;
    },
};
