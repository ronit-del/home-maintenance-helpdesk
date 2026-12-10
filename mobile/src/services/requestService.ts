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

export interface CallLog {
    id: number;
    request_id: number;
    caller_id: number;
    caller_name: string;
    caller_role: string;
    receiver_id: number | null;
    status: string;
    duration_seconds: number;
    recording_url: string | null;
    started_at: string;
    ended_at: string | null;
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
            `${REQUEST_API}/${requestId}/messages`,
        );
        return data;
    },

    async sendMessage(requestId: number, body: string): Promise<RequestMessage> {
        const { data } = await apiClient.post<RequestMessage>(
            `${REQUEST_API}/${requestId}/messages`,
            { body },
        );
        return data;
    },
};




export const callService = {
    async list(requestId: number): Promise<CallLog[]> {
        const { data } = await apiClient.get<CallLog[]>(`${REQUEST_API}/${requestId}/calls`);
        return data;
    },

    async initiate(requestId: number, receiverId?: number | null): Promise<CallLog> {
        const { data } = await apiClient.post<CallLog>(`${REQUEST_API}/${requestId}/calls`, {
            receiver_id: receiverId ?? null,
        });
        return data;
    },

    async end(
        requestId: number,
        callId: number,
        durationSeconds: number,
        status: "completed" | "missed" | "declined" = "completed",
    ): Promise<CallLog> {
        const { data } = await apiClient.patch<CallLog>(
            `${REQUEST_API}/${requestId}/calls/${callId}/end`,
            { duration_seconds: durationSeconds, status },
        );
        return data;
    },

    async uploadRecording(
        requestId: number,
        callId: number,
        fileUri: string,
    ): Promise<CallLog> {
        const form = new FormData();
        form.append("file", {
            uri: fileUri,
            name: `call_${callId}.m4a`,
            type: "audio/m4a",
        } as unknown as Blob);

        const { data } = await apiClient.post<CallLog>(
            `${REQUEST_API}/${requestId}/calls/${callId}/recording`,
            form,
            { headers: { "Content-Type": "multipart/form-data" } },
        );
        return data;
    },
};