import type { Address, AddressInput } from "@/lib/types";
import { apiClient } from "./api";

export const addressService = {
    async listMine(): Promise<Address[]> {
        const { data } = await apiClient.get<Address[]>("/addresses/me");
        return data;
    },

    async create(payload: AddressInput): Promise<Address> {
        const { data } = await apiClient.post<Address>("/addresses", payload);
        return data;
    },

    async update(id: number, payload: AddressInput): Promise<Address> {
        const { data } = await apiClient.patch<Address>(
            `/addresses/${id}`,
            payload,
        );
        return data;
    },

    async setDefault(id: number): Promise<Address> {
        const { data } = await apiClient.patch<Address>(`/addresses/${id}/default`);
        return data;
    },

    async remove(id: number): Promise<void> {
        await apiClient.delete(`/addresses/${id}`);
    },
};
