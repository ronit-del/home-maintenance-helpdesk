import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AppState, DeviceEventEmitter, Platform } from "react-native";
import type { MaintenanceRequest, RequestMessage } from "@/lib/types";
import { apiClient } from "@/services/api";
import type { CallLog } from "./requestService";

export interface LiveAlert {
    title: string;
    body: string;
    request_id?: number;
}

export function useLiveUpdates(userId?: number) {
    const queryClient = useQueryClient();
    const [latestAlert, setLatestAlert] = useState<LiveAlert | null>(null);
    const [incomingCall, setIncomingCall] = useState<CallLog | null>(null);
    const [callAnsweredId, setCallAnsweredId] = useState<number | null>(null);
    const [callEndedId, setCallEndedId] = useState<number | null>(null);
    const retryDelayRef = useRef(1000);

    useEffect(() => {
        if (!userId) return;

        if (
            Platform.OS === "web" &&
            typeof window !== "undefined" &&
            "Notification" in window
        ) {
            if (Notification.permission === "default") {
                Notification.requestPermission().catch(() => { });
            }
        }

        let ws: WebSocket | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let isUnmounted = false;

        const baseUrl = (
            apiClient.defaults.baseURL || "http://127.0.0.1:8000"
        ).replace(/\/$/, "");
        const wsUrl =
            baseUrl.replace(/^http/, "ws") + `/notifications/ws/user/${userId}`;

        const syncAllQueries = () => {
            queryClient.invalidateQueries({ queryKey: ["requests"] });
            queryClient.invalidateQueries({ queryKey: ["technician-jobs"] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
            queryClient.invalidateQueries({ queryKey: ["bills"] });
        };

        const connect = () => {
            if (isUnmounted) return;
            ws = new WebSocket(wsUrl);

            ws.onopen = () => {
                retryDelayRef.current = 1000;
            };

            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);

                    if (msg.notification) {
                        queryClient.setQueryData<any[]>(["notifications"], (old = []) => {
                            if (old.some((n) => n.id === msg.notification.id)) return old;
                            return [msg.notification, ...old];
                        });
                    } else {
                        queryClient.invalidateQueries({ queryKey: ["notifications"] });
                    }

                    // 1. Handle real-time chat messages
                    if (msg.event === "new_message" && msg.request_id) {
                        const incomingMsg: RequestMessage | undefined = msg.request?.message;
                        if (incomingMsg) {
                            queryClient.setQueryData<RequestMessage[]>(
                                ["request-messages", msg.request_id],
                                (old = []) => {
                                    if (old.some((m) => m.id === incomingMsg.id)) return old;
                                    return [...old, incomingMsg];
                                },
                            );
                        } else {
                            queryClient.invalidateQueries({
                                queryKey: ["request-messages", msg.request_id],
                            });
                        }
                    }
                    // 2. Handle real-time voice call signaling BEFORE generic msg.request
                    else if (msg.event === "incoming_call" && msg.request?.call) {
                        setIncomingCall(msg.request.call as CallLog);
                    } else if (msg.event === "call_answered" && msg.request?.call) {
                        setCallAnsweredId((msg.request.call as CallLog).id);
                    } else if (msg.event === "call_ended" && msg.request?.call) {
                        const ended = msg.request.call as CallLog;
                        setCallEndedId(ended.id);
                        setIncomingCall((prev) => (prev?.id === ended.id ? null : prev));
                        // Inside ws.onmessage:
                    } else if (msg.event === "call_signal" && msg.request) {
                        DeviceEventEmitter.emit("webrtc_signal", msg.request);
                        return; // Don't show a toast banner for WebRTC ICE packets
                    }
                    // 3. Handle maintenance request object updates
                    else if (msg.request) {
                        const updatedReq: MaintenanceRequest = msg.request;
                        const upsertRequest = (old: MaintenanceRequest[] = []) => {
                            const exists = old.some((r) => r.id === updatedReq.id);
                            return exists
                                ? old.map((r) => (r.id === updatedReq.id ? updatedReq : r))
                                : [updatedReq, ...old];
                        };
                        queryClient.setQueryData<MaintenanceRequest[]>(
                            ["requests"],
                            upsertRequest,
                        );
                        queryClient.setQueryData<MaintenanceRequest[]>(
                            ["technician-jobs"],
                            upsertRequest,
                        );
                        queryClient.setQueryData(
                            ["requests", String(updatedReq.id)],
                            updatedReq,
                        );
                    } else {
                        queryClient.invalidateQueries({ queryKey: ["requests"] });
                        queryClient.invalidateQueries({ queryKey: ["technician-jobs"] });
                    }

                    // Invalidate bills cache only when billing/payment events occur
                    if (msg.event === "job_closed" || msg.event === "bill_paid") {
                        queryClient.invalidateQueries({ queryKey: ["bills"] });
                    }

                    setLatestAlert({
                        title: msg.title,
                        body: msg.body,
                        request_id: msg.request_id,
                    });
                    setTimeout(() => setLatestAlert(null), 5000);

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

            ws.onclose = () => {
                if (isUnmounted) return;
                const delay = retryDelayRef.current;
                retryDelayRef.current = Math.min(delay * 2, 30000);
                reconnectTimer = setTimeout(connect, delay);
            };
        };

        connect();

        const appStateSub = AppState.addEventListener("change", (nextState) => {
            if (nextState === "active") {
                syncAllQueries();
                if (!ws || ws.readyState === WebSocket.CLOSED) {
                    connect();
                }
            }
        });

        return () => {
            isUnmounted = true;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            appStateSub.remove();
            ws?.close();
        };
    }, [userId, queryClient]);

    return {
        latestAlert,
        clearAlert: () => setLatestAlert(null),
        incomingCall,
        clearIncomingCall: () => setIncomingCall(null),
        callAnsweredId,
        callEndedId,
    };
}