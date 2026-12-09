import { apiClient } from "./api";

export interface NotificationItem {
    id: number;
    request_id: number | null;
    title: string;
    body: string;
    type: string;
    is_read: boolean;
    created_at: string;
}

const NOTIFICATION_API = "/notifications";

export const notificationService = {
    async list(): Promise<NotificationItem[]> {
        const { data } = await apiClient.get<NotificationItem[]>(
            `${NOTIFICATION_API}/get_notification`,
        );
        return data;
    },

    async markRead(id: number): Promise<void> {
        await apiClient.patch(`${NOTIFICATION_API}/mark_as_read/${id}/read`);
    },

    async markAllRead(): Promise<void> {
        await apiClient.patch(`${NOTIFICATION_API}/mark_all_read`);
    },
};
