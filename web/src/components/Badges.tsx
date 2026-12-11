import type { Priority, Status } from "../lib/types";

const statusStyles: Record<Status, { style: string; label: string }> = {
    open: {
        style: "border-sky-400/20 bg-sky-400/10 text-sky-300",
        label: "Open",
    },
    assigned: {
        style: "border-indigo-400/20 bg-indigo-400/10 text-indigo-300",
        label: "Assigned",
    },
    reopened: {
        style: "border-indigo-400/20 bg-indigo-400/10 text-indigo-300",
        label: "Re opened",
    },
    in_progress: {
        style: "border-warning/20 bg-warning/10 text-warning",
        label: "In progress",
    },
    resolved: {
        style: "border-positive/20 bg-positive/10 text-positive",
        label: "Resolved",
    },
    closed: { style: "border-line bg-white/5 text-ink-muted", label: "Closed" },
    cancelled: {
        style: "border-negative/20 bg-negative/10 text-negative",
        label: "Cancelled",
    },
};

const priorityStyles: Record<Priority, string> = {
    low: "border-line bg-white/5 text-ink-muted",
    medium: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    high: "border-warning/20 bg-warning/10 text-warning",
    urgent: "border-negative/20 bg-negative/10 text-negative",
};

export function StatusBadge({ status }: { status: Status }) {
    const s = statusStyles[status];
    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${s.style}`}
        >
            <span className="size-1.5 rounded-full bg-current" />
            {s.label}
        </span>
    );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
    const p = priorityStyles[priority];
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${p}`}
        >
            {priority}
        </span>
    );
}