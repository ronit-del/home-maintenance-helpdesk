import type { Category, PricingType, ServiceAddon, Subcategory } from "../lib/types";
import { apiClient } from "./client";

export const catalogApi = {
    // --- Categories ---
    async getCategories(includeInactive = true): Promise<Category[]> {
        const { data } = await apiClient.get<Category[]>(
            `/catalog/get_categories?include_inactive=${includeInactive}`
        );
        return data;
    },

    async createCategory(payload: {
        name: string;
        description?: string;
        icon?: string;
        sort_order?: number;
        is_active?: boolean;
    }): Promise<Category> {
        const { data } = await apiClient.post<Category>("/catalog/create_categories", payload);
        return data;
    },

    async updateCategory(
        id: number,
        payload: Partial<{
            name: string;
            description: string | null;
            icon: string;
            sort_order: number;
            is_active: boolean;
        }>
    ): Promise<Category> {
        const { data } = await apiClient.patch<Category>(`/catalog/update_categories/${id}`, payload);
        return data;
    },

    async deleteCategory(id: number): Promise<void> {
        await apiClient.delete(`/catalog/delete_categories/${id}`);
    },

    // --- Subcategories ---
    async createSubcategory(payload: {
        category_id: number;
        name: string;
        description?: string;
        base_price: number;
        pricing_type: PricingType;
        unit_label: string;
        min_quantity?: number;
        sort_order?: number;
        is_active?: boolean;
    }): Promise<Subcategory> {
        const { data } = await apiClient.post<Subcategory>("/catalog/create_subcategories", payload);
        return data;
    },

    async updateSubcategory(
        id: number,
        payload: Partial<{
            name: string;
            description: string | null;
            base_price: number;
            pricing_type: PricingType;
            unit_label: string;
            min_quantity: number;
            sort_order: number;
            is_active: boolean;
        }>
    ): Promise<Subcategory> {
        const { data } = await apiClient.patch<Subcategory>(`/catalog/update_subcategories/${id}`, payload);
        return data;
    },

    async deleteSubcategory(id: number): Promise<void> {
        await apiClient.delete(`/catalog/delete_subcategories/${id}`);
    },

    // --- Add-ons ---
    async createAddon(payload: {
        category_id: number;
        subcategory_id?: number | null;
        name: string;
        description?: string;
        price: number;
        is_active?: boolean;
    }): Promise<ServiceAddon> {
        const { data } = await apiClient.post<ServiceAddon>("/catalog/create_addons", payload);
        return data;
    },

    async updateAddon(
        id: number,
        payload: Partial<{
            subcategory_id: number | null;
            name: string;
            description: string | null;
            price: number;
            is_active: boolean;
        }>
    ): Promise<ServiceAddon> {
        const { data } = await apiClient.patch<ServiceAddon>(`/catalog/update_addons/${id}`, payload);
        return data;
    },

    async deleteAddon(id: number): Promise<void> {
        await apiClient.delete(`/catalog/delete_addons/${id}`);
    },
};