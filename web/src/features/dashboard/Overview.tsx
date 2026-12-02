import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import { requestsApi } from "../../api/requests";

export function Overview() {
    const { data: requests = [], isLoading } = useQuery({
        queryKey: ["requests"],
        queryFn: async () => await requestsApi.list(100),
    });

    if (isLoading) return <div>Loading dashboard...</div>;

    const stats = [
        {
            label: "Open (Unassigned)",
            count: requests.filter((r) => r.status === "open").length,
        },
        {
            label: "Assigned",
            count: requests.filter((r) => r.status === "assigned").length,
        },
        {
            label: "In Progress",
            count: requests.filter((r) => r.status === "in_progress").length,
        },
        {
            label: "Resolved / Closed",
            count: requests.filter((r) => ["resolved", "closed"].includes(r.status))
                .length,
        },
    ];

    const needsAttention = requests.filter(
        (r) => r.status === "open" || r.decline_reason,
    );

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            <div>
                <h1 style={{ fontSize: "24px", fontWeight: 700 }}>
                    Dashboard Overview
                </h1>
                <p style={{ color: "var(--color-muted)", fontSize: "14px" }}>
                    Monitor active building maintenance and technician assignments
                </p>
            </div>

            {/* KPI Cards */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "16px",
                }}
            >
                {stats.map((s) => (
                    <div
                        key={s.label}
                        style={{
                            backgroundColor: "var(--color-card)",
                            borderRadius: "var(--radius-card)",
                            border: "1px solid var(--color-border)",
                            padding: "20px",
                        }}
                    >
                        <div
                            style={{
                                fontSize: "13px",
                                color: "var(--color-muted)",
                                fontWeight: 600,
                            }}
                        >
                            {s.label}
                        </div>
                        <div
                            style={{
                                fontSize: "32px",
                                fontWeight: 700,
                                color: "var(--color-primary)",
                                marginTop: "6px",
                            }}
                        >
                            {s.count}
                        </div>
                    </div>
                ))}
            </div>

            {/* Needs Attention Table */}
            <div
                style={{
                    backgroundColor: "var(--color-card)",
                    borderRadius: "var(--radius-card)",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "16px",
                    }}
                >
                    <h2 style={{ fontSize: "18px", fontWeight: 700 }}>
                        Needs Attention ({needsAttention.length})
                    </h2>
                    <Link
                        to="/requests"
                        style={{
                            color: "var(--color-primary)",
                            fontWeight: 600,
                            fontSize: "14px",
                            textDecoration: "none",
                        }}
                    >
                        View all requests →
                    </Link>
                </div>

                {needsAttention.length === 0 ? (
                    <p style={{ color: "var(--color-muted)", fontSize: "14px" }}>
                        All open requests have been assigned.
                    </p>
                ) : (
                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "14px",
                            textAlign: "left",
                        }}
                    >
                        <thead>
                            <tr
                                style={{
                                    borderBottom: "1px solid var(--color-border)",
                                    color: "var(--color-muted)",
                                }}
                            >
                                <th style={{ padding: "10px 8px" }}>Issue</th>
                                <th style={{ padding: "10px 8px" }}>Flat</th>
                                <th style={{ padding: "10px 8px" }}>Priority</th>
                                <th style={{ padding: "10px 8px" }}>Status</th>
                                <th style={{ padding: "10px 8px" }}>Note</th>
                            </tr>
                        </thead>
                        <tbody>
                            {needsAttention.map((r) => (
                                <tr
                                    key={r.id}
                                    style={{ borderBottom: "1px solid var(--color-border)" }}
                                >
                                    <td style={{ padding: "12px 8px", fontWeight: 600 }}>
                                        <Link
                                            to={`/requests/${r.id}`}
                                            style={{
                                                color: "var(--color-text)",
                                                textDecoration: "none",
                                            }}
                                        >
                                            {r.title}
                                        </Link>
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        {r.address.area_locality}, {r.address.city} ({r.address.postal_code})
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <PriorityBadge priority={r.priority} />
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <StatusBadge status={r.status} />
                                    </td>
                                    <td
                                        style={{
                                            padding: "12px 8px",
                                            color: "var(--color-danger)",
                                            fontSize: "13px",
                                        }}
                                    >
                                        {r.decline_reason
                                            ? `Declined: "${r.decline_reason}"`
                                            : "Awaiting assignment"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
