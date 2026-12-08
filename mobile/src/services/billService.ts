import type { Bill } from "@/lib/types";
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

    async payOnline(id: number, transactionRef?: string): Promise<Bill> {
        const { data } = await apiClient.post<Bill>(`/bills/${id}/pay`, {
            transaction_ref: transactionRef || `PAY-${Date.now()}`,
        });
        return data;
    },
};