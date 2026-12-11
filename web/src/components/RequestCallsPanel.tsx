import { useQuery } from "@tanstack/react-query";
import { PhoneCall } from "lucide-react";
import { Panel } from "./ui";
import { requestsApi } from "../api/requests"


export function RequestCallsPanel({ requestId }: { requestId: number }) {
    const baseUrl = (import.meta.env.VITE_API_URL || "http://localhost:8001").replace(/\/$/, "");

    const { data: calls = [], isLoading } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestsApi.getCalls(requestId),
    });

    if (isLoading || calls.length === 0) return null;

    return (
        <Panel className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-ink sm:px-6">
                <span className="grid size-7 place-items-center rounded-lg bg-brand/10 text-brand">
                    <PhoneCall size={15} />
                </span>
                Call Logs & Recordings ({calls.length})
            </div>
            <div className="divide-y divide-line px-5 py-4 sm:px-6">
                {calls.map((c) => (
                    <div key={c.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-ink">
                                {c.caller_name} ({c.caller_role}) ·{" "}
                                <span className="uppercase text-ink-muted">{c.status}</span>
                            </span>
                            <span className="text-[11px] text-ink-muted">
                                {c.duration_seconds}s · {new Date(c.started_at).toLocaleString()}
                            </span>
                            <span className="rounded bg-line/70 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink">
                                {c.call_type === "video" ? "Video" : "Voice"}
                            </span>
                        </div>
                        {c.recording_url ? (
                            <audio
                                controls
                                preload="none"
                                src={`${baseUrl}${c.recording_url}`}
                                className="h-9 w-full"
                            />
                        ) : (
                            <p className="text-[11px] text-ink-muted">No audio recording attached.</p>
                        )}
                    </div>
                ))}
            </div>
        </Panel>
    );
}