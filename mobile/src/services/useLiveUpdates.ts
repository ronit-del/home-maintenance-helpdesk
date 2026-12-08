import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { apiClient } from "@/services/api";

export interface LiveAlert {
    title: string;
    body: string;
    request_id?: number;
}

export function useLiveUpdates(userId?: number) {
    const queryClient = useQueryClient();
    const [latestAlert, setLatestAlert] = useState<LiveAlert | null>(null);

    useEffect(() => {
        if (!userId) return;

        // 1. Request Browser Notification permission on Web
        if (Platform.OS === "web" && typeof window !== "undefined" && "Notification" in window) {
            if (Notification.permission === "default") {
                Notification.requestPermission().catch(() => { });
            }
        }

        const baseUrl = (
            apiClient.defaults.baseURL || "http://127.0.0.1:8000"
        ).replace(/\/$/, "");
        const wsUrl =
            baseUrl.replace(/^http/, "ws") + `/notifications/ws/user/${userId}`;
        const ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);

                // Refresh live lists and bell badge immediately
                queryClient.invalidateQueries({ queryKey: ["requests"] });
                queryClient.invalidateQueries({ queryKey: ["technician-jobs"] });
                queryClient.invalidateQueries({ queryKey: ["notifications"] });

                // Show in-app top banner on both Mobile & Web
                setLatestAlert({
                    title: msg.title,
                    body: msg.body,
                    request_id: msg.request_id,
                });

                // Auto-dismiss banner after 5 seconds
                setTimeout(() => setLatestAlert(null), 5000);

                // 2. Trigger OS-level Desktop Popup Notification when running in Browser
                if (
                    Platform.OS === "web" &&
                    typeof window !== "undefined" &&
                    "Notification" in window &&
                    Notification.permission === "granted"
                ) {
                    const browserNotif = new Notification(msg.title, {
                        body: msg.body,
                        icon: "/favicon.ico",
                    });
                    browserNotif.onclick = () => {
                        window.focus();
                        browserNotif.close();
                    };
                }
            } catch (err) {
                console.error("Live WS parse error:", err);
            }
        };

        return () => ws.close();
    }, [userId, queryClient]);

    return { latestAlert, clearAlert: () => setLatestAlert(null) };
}
