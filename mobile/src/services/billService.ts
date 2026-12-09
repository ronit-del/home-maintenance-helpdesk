import type { Bill, BillPayPayload } from "@/lib/types";
import { apiClient } from "./api";

export const billService = {
    async listMine(): Promise<Bill[]> {
        const { data } = await apiClient.get<Bill[]>("/bills");
        return data;
    },

    async getById(id: number): Promise<Bill> {
        const { data } = await apiClient.get<Bill>(`/bills/${id}`);
        return data;
    },

    async payOnline(id: number, payload: BillPayPayload): Promise<Bill> {
        const { data } = await apiClient.post<Bill>(`/bills/${id}/pay`, {
            payment_method: payload.payment_method,
            transaction_ref: payload.transaction_ref || `UPI-${Date.now()}`,
            amount_paid: payload.amount_paid,
        });
        return data;
    },
};
