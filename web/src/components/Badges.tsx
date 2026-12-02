import type { Priority, Status } from "../lib/types";

const statusStyles: Record<Status, { bg: string; color: string; label: string }> = {
    open: { bg: "#DBEAFE", color: "#1E3A8A", label: "Open" },
    assigned: { bg: "#E0E7FF", color: "#3730A3", label: "Assigned" },
    in_progress: { bg: "#FEF3C7", color: "#78350F", label: "In Progress" },
    resolved: { bg: "#D1FAE5", color: "#065F46", label: "Resolved" },
    closed: { bg: "#E5E7EB", color: "#374151", label: "Closed" },
    cancelled: { bg: "#FEE2E2", color: "#7F1D1D", label: "Cancelled" },
};

const priorityStyles: Record<Priority, { bg: string; color: string }> = {
    low: { bg: "#F1F5F9", color: "#475569" },
    medium: { bg: "#E0F2FE", color: "#0369A1" },
    high: { bg: "#FFEDD5", color: "#C2410C" },
    urgent: { bg: "#FEE2E2", color: "#B91C1C" },
};

export function StatusBadge({ status }: { status: Status }) {
    const s = statusStyles[status];
    return (
        <span
            style={{
                display: "inline-block",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                backgroundColor: s.bg,
                color: s.color,
            }}
        >
            {s.label}
        </span>
    );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
    const p = priorityStyles[priority];
    return (
        <span
            style={{
                display: "inline-block",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                textTransform: "capitalize",
                backgroundColor: p.bg,
                color: p.color,
            }}
        >
            {priority}
        </span>
    );
}