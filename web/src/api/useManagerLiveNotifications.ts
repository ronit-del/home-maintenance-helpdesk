import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export function useManagerLiveNotifications(enabled: boolean = true) {
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!enabled) return;

        const apiUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
        const wsUrl = apiUrl.replace(/^http/, "ws") + "/notifications/ws/manager";
        const ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                // Refresh requests table and notifications bell immediately
                queryClient.invalidateQueries({ queryKey: ["requests"] });
                queryClient.invalidateQueries({ queryKey: ["notifications"] });

                if ("Notification" in window && Notification.permission === "granted") {
                    new Notification(msg.title, { body: msg.body });
                }
            } catch (err) {
                console.error("WebSocket message parse error:", err);
            }
        };

        return () => ws.close();
    }, [enabled, queryClient]);
}