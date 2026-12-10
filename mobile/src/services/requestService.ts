import type {
    AddressInput,
    CompleteAndBillPayload,
    MaintenanceRequest,
    RequestMessage,
    Status,
} from "@/lib/types";
import { apiClient } from "./api";

export interface CreateRequestPayload {
    title: string;
    description: string;
    category_id: number;
    subcategory_id?: number | null;
    quantity?: number;
    addon_ids?: number[];
    contact_phone?: string;
    address_id?: number;
    address?: AddressInput;
    scheduled_date?: string | null;
    scheduled_slot?: string | null;
    payment_method?: string | null;
    payment_status?: string;
}

const REQUEST_API = "/requests";

export const requestService = {
    async list(): Promise<MaintenanceRequest[]> {
        const { data } = await apiClient.get<MaintenanceRequest[]>(REQUEST_API);
        return data;
    },

    async getById(id: string | number): Promise<MaintenanceRequest> {
        const { data } = await apiClient.get<MaintenanceRequest>(
            `${REQUEST_API}/${id}`,
        );
        return data;
    },

    async create(payload: CreateRequestPayload): Promise<MaintenanceRequest> {
        const { data } = await apiClient.post<MaintenanceRequest>(
            "/requests",
            payload,
        );
        return data;
    },

    async updateStatus(
        id: string | number,
        status: Status,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.patch<MaintenanceRequest>(
            `${REQUEST_API}/${id}/status`,
            { status },
        );
        return data;
    },

    async acceptJob(id: string | number): Promise<MaintenanceRequest> {
        const { data } = await apiClient.post<MaintenanceRequest>(
            `${REQUEST_API}/${id}/accept`,
        );
        return data;
    },

    async declineJob(
        id: string | number,
        reason: string,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.post<MaintenanceRequest>(
            `${REQUEST_API}/${id}/decline`,
            { reason },
        );
        return data;
    },

    async reopen(id: string | number, reason: string): Promise<MaintenanceRequest> {
        const { data } = await apiClient.post<MaintenanceRequest>(
            `${REQUEST_API}/${id}/reopen`,
            { reason },
        );
        return data;
    },

    async completeAndBill(
        id: string | number,
        payload: CompleteAndBillPayload,
    ): Promise<MaintenanceRequest> {
        const { data } = await apiClient.post<MaintenanceRequest>(
            `${REQUEST_API}/${id}/complete-and-bill`,
            payload,
        );
        return data;
    },

    async messageList(requestId: number): Promise<RequestMessage[]> {
        const { data } = await apiClient.get<RequestMessage[]>(
            `${REQUEST_API}${requestId}/messages`,
        );
        return data;
    },

    async sendMessage(requestId: number, body: string): Promise<RequestMessage> {
        const { data } = await apiClient.post<RequestMessage>(
            `${REQUEST_API}${requestId}/messages`,
            { body },
        );
        return data;
    },
};
