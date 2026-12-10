import { apiClient } from "./api";

export interface AIChatMessage {
    id: number;
    role: "user" | "assistant";
    content: string;
    suggested_category_slug: string | null;
    suggested_title: string | null;
    created_at: string;
}

const AI_API = "/ai/chat"

export const aiChatService = {
    async list(): Promise<AIChatMessage[]> {
        const { data } = await apiClient.get<AIChatMessage[]>(AI_API);
        return data;
    },

    async send(message: string): Promise<AIChatMessage[]> {
        const { data } = await apiClient.post<AIChatMessage[]>(AI_API, {
            message,
        });
        return data;
    },

    async clear(): Promise<void> {
        await apiClient.delete(AI_API);
    },
};