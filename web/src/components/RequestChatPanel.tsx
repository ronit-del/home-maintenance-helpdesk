import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { requestsApi } from "../api/requests";
import { type RequestMessage } from "../lib/types";
import { useAuth } from "../lib/auth";
import { Panel } from "./ui";

export function RequestChatPanel({ requestId }: { requestId: number }) {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [text, setText] = useState("");
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const { data: messages = [], isLoading } = useQuery({
        queryKey: ["request-messages", requestId],
        queryFn: () => requestsApi.messageList(requestId),
        refetchInterval: 5000, // Fallback sync alongside live WebSocket
    });

    const sendMutation = useMutation({
        mutationFn: (body: string) => requestsApi.sendMessage(requestId, body),
        onSuccess: (created) => {
            setText("");
            queryClient.setQueryData<RequestMessage[]>(
                ["request-messages", requestId],
                (prev = []) => [...prev, created],
            );
        },
    });

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || sendMutation.isPending) return;
        sendMutation.mutate(trimmed);
    };

    return (
        <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <span className="grid size-7 place-items-center rounded-lg bg-brand/10 text-brand">
                        <MessageSquare size={15} />
                    </span>
                    Request Conversation ({messages.length})
                </div>
                <span className="text-[11px] text-ink-muted">
                    Resident · Technician · Coordinator
                </span>
            </div>

            <div className="max-h-80 space-y-3 overflow-y-auto bg-canvas/50 p-5 sm:px-6">
                {isLoading ? (
                    <p className="text-xs text-ink-muted">Loading messages…</p>
                ) : messages.length === 0 ? (
                    <p className="py-6 text-center text-xs text-ink-muted">
                        No messages yet. Start the conversation below.
                    </p>
                ) : (
                    messages.map((m) => {
                        const isMine = m.sender_id === user?.id;
                        return (
                            <div
                                key={m.id}
                                className={`flex flex-col ${isMine ? "items-end" : "items-start"
                                    }`}
                            >
                                <div className="mb-1 flex items-center gap-1.5 text-[10px] text-ink-muted">
                                    <span className="font-semibold text-ink">
                                        {isMine ? "You" : m.sender_name}
                                    </span>
                                    <span className="rounded bg-line/70 px-1.5 py-0.5 uppercase">
                                        {m.sender_role}
                                    </span>
                                    <span>
                                        {new Date(m.created_at).toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                                <div
                                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-5 ${isMine
                                        ? "bg-brand text-white"
                                        : "border border-line bg-white text-ink"
                                        }`}
                                >
                                    {m.body}
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-line bg-white p-3.5 sm:px-6"
            >
                <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a message to resident or technician…"
                    className="field flex-1 !text-xs"
                />
                <button
                    type="submit"
                    disabled={!text.trim() || sendMutation.isPending}
                    className="btn-primary inline-flex items-center gap-1.5"
                >
                    <Send size={14} />
                    {sendMutation.isPending ? "Sending…" : "Send"}
                </button>
            </form>
        </Panel>
    );
}
