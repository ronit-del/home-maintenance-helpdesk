import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { requestsApi, usersApi } from "../../api";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import { formatCurrency, type Status } from "../../lib/types";

const statuses: ("all" | Status)[] = [
    "all",
    "open",
    "assigned",
    "in_progress",
    "resolved",
    "closed",
    "cancelled",
];

export function RequestsList() {
    const [filter, setFilter] = useState<"all" | Status>("all");
    const [citySearch, setCitySearch] = useState("");

    const { data: requests = [], isLoading } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestsApi.list(100),
    });

    const { data: users = [] } = useQuery({
        queryKey: ["users"],
        queryFn: () => usersApi.list(),
    });

    const techMap = new Map(users.map((u) => [u.id, u.name]));

    const filtered = requests.filter((r) => {
        const matchesStatus = filter === "all" || r.status === filter;
        const matchesCity =
            !citySearch.trim() ||
            r.address.city.toLowerCase().includes(citySearch.trim().toLowerCase());
        return matchesStatus && matchesCity;
    });

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <h1 style={{ fontSize: "24px", fontWeight: 700 }}>Maintenance Requests</h1>

            {/* Filter Pills + City Search */}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {statuses.map((s) => {
                        const active = filter === s;
                        return (
                            <button
                                key={s}
                                onClick={() => setFilter(s)}
                                style={{
                                    padding: "7px 14px",
                                    borderRadius: "999px",
                                    border: "1px solid",
                                    borderColor: active ? "var(--color-primary)" : "var(--color-border)",
                                    backgroundColor: active ? "var(--color-primary)" : "var(--color-card)",
                                    color: active ? "var(--color-onPrimary)" : "var(--color-text)",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    textTransform: "capitalize",
                                    cursor: "pointer",
                                }}
                            >
                                {s.replace("_", " ")}
                            </button>
                        );
                    })}
                </div>

                <input
                    type="text"
                    placeholder="Filter by city (e.g. Ahmedabad)..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    style={{
                        padding: "8px 12px",
                        borderRadius: "var(--radius-input)",
                        border: "1px solid var(--color-border)",
                        backgroundColor: "var(--color-card)",
                        color: "var(--color-text)",
                        fontSize: "13px",
                        width: "250px",
                    }}
                />
            </div>

            {/* Table Card */}
            <div
                style={{
                    backgroundColor: "var(--color-card)",
                    borderRadius: "var(--radius-card)",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                    overflowX: "auto",
                }}
            >
                {isLoading ? (
                    <div>Loading requests...</div>
                ) : filtered.length === 0 ? (
                    <p style={{ color: "var(--color-muted)", fontSize: "14px" }}>No matching requests found.</p>
                ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px", textAlign: "left" }}>
                        <thead>
                            <tr style={{ borderBottom: "1px solid var(--color-border)", color: "var(--color-muted)" }}>
                                <th style={{ padding: "10px 8px" }}>ID</th>
                                <th style={{ padding: "10px 8px" }}>Issue & Service</th>
                                <th style={{ padding: "10px 8px" }}>Location</th>
                                <th style={{ padding: "10px 8px" }}>Est. Total</th>
                                <th style={{ padding: "10px 8px" }}>Priority</th>
                                <th style={{ padding: "10px 8px" }}>Status</th>
                                <th style={{ padding: "10px 8px" }}>Technician</th>
                                <th style={{ padding: "10px 8px" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((r) => (
                                <tr key={r.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                                    <td style={{ padding: "12px 8px", color: "var(--color-muted)" }}>#{r.id}</td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <div style={{ fontWeight: 600 }}>{r.title}</div>
                                        <div style={{ fontSize: "12px", color: "var(--color-muted)" }}>
                                            {r.category.name}
                                            {r.subcategory ? ` · ${r.subcategory.name} (${r.quantity} ${r.subcategory.unit_label})` : ""}
                                        </div>
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <div>
                                            {r.address.area_locality}, {r.address.city}
                                        </div>
                                        <div style={{ fontSize: "12px", color: "var(--color-muted)" }}>{r.address.postal_code}</div>
                                    </td>
                                    <td style={{ padding: "12px 8px", fontWeight: 700, color: "var(--color-primary)" }}>
                                        {formatCurrency(r.estimated_total)}
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <PriorityBadge priority={r.priority} />
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <StatusBadge status={r.status} />
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        {r.assigned_to_id ? techMap.get(r.assigned_to_id) ?? `#${r.assigned_to_id}` : "Unassigned"}
                                    </td>
                                    <td style={{ padding: "12px 8px" }}>
                                        <Link
                                            to={`/requests/${r.id}`}
                                            style={{
                                                padding: "6px 12px",
                                                borderRadius: "var(--radius-button)",
                                                backgroundColor: "var(--color-soft)",
                                                color: "var(--color-softText)",
                                                textDecoration: "none",
                                                fontWeight: 600,
                                                fontSize: "13px",
                                            }}
                                        >
                                            Manage
                                        </Link>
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