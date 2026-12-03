import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { errorMessage, requestsApi, usersApi } from "../../api";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import { formatAddress, formatCurrency, type Priority, type Status } from "../../lib/types";

export function RequestDetail() {
    const { id } = useParams<{ id: string }>();
    const queryClient = useQueryClient();
    const [techId, setTechId] = useState<string>("");
    const [priority, setPriority] = useState<Priority>("medium");

    const { data: req, isLoading } = useQuery({
        queryKey: ["requests", id],
        queryFn: () => requestsApi.getById(id!),
        enabled: Boolean(id),
    });

    const { data: technicians = [] } = useQuery({
        queryKey: ["users", "technician"],
        queryFn: () => usersApi.list("technician"),
    });

    useEffect(() => {
        if (req) {
            setTechId(req.assigned_to_id ? String(req.assigned_to_id) : "");
            setPriority(req.priority);
        }
    }, [req]);

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["requests"] });

    const assignMutation = useMutation({
        mutationFn: () => requestsApi.assign(id!, Number(techId)),
        onSuccess: invalidate,
    });

    const priorityMutation = useMutation({
        mutationFn: (newPriority: Priority) => requestsApi.updatePriority(id!, newPriority),
        onSuccess: invalidate,
    });

    const statusMutation = useMutation({
        mutationFn: (status: Status) => requestsApi.updateStatus(id!, status),
        onSuccess: invalidate,
    });

    if (isLoading || !req) return <div>Loading request...</div>;

    const canAssign = ["open", "assigned", "in_progress"].includes(req.status);
    const isFinished = ["closed", "cancelled"].includes(req.status);

    const sortedTechnicians = technicians.slice().sort((a, b) => {
        const aMatch = a.address?.city?.toLowerCase() === req.address.city.toLowerCase() ? 1 : 0;
        const bMatch = b.address?.city?.toLowerCase() === req.address.city.toLowerCase() ? 1 : 0;
        return bMatch - aMatch;
    });

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <Link
                to="/requests"
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "var(--color-primary)",
                    textDecoration: "none",
                    fontWeight: 600,
                    fontSize: "14px",
                }}
            >
                <ArrowLeft size={16} /> Back to Requests
            </Link>

            {/* Two-Column Detail Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "24px", alignItems: "start" }}>
                {/* Left: Problem & Service Details */}
                <div
                    style={{
                        backgroundColor: "var(--color-card)",
                        borderRadius: "var(--radius-card)",
                        border: "1px solid var(--color-border)",
                        padding: "24px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px",
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", color: "var(--color-muted)", fontWeight: 600 }}>
                            Request #{req.id} · {req.address.city}
                        </span>
                        <StatusBadge status={req.status} />
                    </div>

                    <h1 style={{ fontSize: "22px", fontWeight: 700 }}>{req.title}</h1>
                    <p style={{ fontSize: "15px", lineHeight: 1.6 }}>{req.description}</p>

                    {/* Service & Pricing Breakdown */}
                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "12px",
                            alignItems: "center",
                            paddingTop: "12px",
                            borderTop: "1px solid var(--color-border)",
                        }}
                    >
                        <span style={{ fontSize: "13px", color: "var(--color-muted)" }}>
                            Category: <strong style={{ color: "var(--color-text)" }}>{req.category.name}</strong>
                            {req.subcategory &&
                                ` — ${req.subcategory.name} (${req.quantity} ${req.subcategory.unit_label})`}
                        </span>
                        <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--color-primary)" }}>
                            Est. Total: {formatCurrency(req.estimated_total)}
                        </span>
                        <PriorityBadge priority={req.priority} />
                    </div>

                    {req.selected_addons.length > 0 && (
                        <div style={{ fontSize: "13px", color: "var(--color-muted)" }}>
                            <strong style={{ color: "var(--color-text)" }}>Selected Add-ons:</strong>{" "}
                            {req.selected_addons.map((a) => `${a.name} (+${formatCurrency(a.price)})`).join(", ")}
                        </div>
                    )}

                    {/* Exact Service Address & Contact */}
                    <div
                        style={{
                            padding: "14px",
                            borderRadius: "12px",
                            backgroundColor: "var(--color-background)",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            fontSize: "13px",
                        }}
                    >
                        <div>
                            <strong>Service Address:</strong>{" "}
                            <span style={{ color: "var(--color-muted)" }}>{formatAddress(req.address)}</span>
                        </div>
                        {req.contact_phone && (
                            <div>
                                <strong>Contact Phone:</strong>{" "}
                                <span style={{ color: "var(--color-muted)" }}>{req.contact_phone}</span>
                            </div>
                        )}
                    </div>

                    {req.decline_reason && (
                        <div
                            style={{
                                padding: "12px 16px",
                                borderRadius: "10px",
                                backgroundColor: "#FEE2E2",
                                color: "#7F1D1D",
                                fontSize: "14px",
                            }}
                        >
                            <strong>Previously declined by technician:</strong> {req.decline_reason}
                        </div>
                    )}

                    {req.accepted_at && (
                        <div style={{ fontSize: "13px", color: "var(--color-primary)", fontWeight: 600 }}>
                            ✓ Accepted by technician on {new Date(req.accepted_at).toLocaleString()}
                        </div>
                    )}
                </div>

                {/* Right: Manager Actions */}
                <div
                    style={{
                        backgroundColor: "var(--color-card)",
                        borderRadius: "var(--radius-card)",
                        border: "1px solid var(--color-border)",
                        padding: "24px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "20px",
                    }}
                >
                    <h2 style={{ fontSize: "16px", fontWeight: 700 }}>Manager Controls</h2>

                    {/* Assign Technician */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <label style={{ fontSize: "13px", fontWeight: 600 }}>Assign Technician</label>
                        <select
                            disabled={!canAssign}
                            value={techId}
                            onChange={(e) => setTechId(e.target.value)}
                            style={{
                                padding: "10px",
                                borderRadius: "var(--radius-input)",
                                border: "1px solid var(--color-border)",
                                backgroundColor: "var(--color-card)",
                                color: "var(--color-text)",
                                fontSize: "14px",
                            }}
                        >
                            <option value="">-- Select Technician --</option>
                            {sortedTechnicians.map((t) => {
                                const isSameCity =
                                    t.address?.city?.toLowerCase() === req.address.city.toLowerCase();
                                return (
                                    <option key={t.id} value={t.id}>
                                        {t.name} — {t.address?.city ?? "No city"}
                                        {t.address?.area_locality ? ` (${t.address.area_locality})` : ""}
                                        {isSameCity ? " ★ Same City" : ""}
                                    </option>
                                );
                            })}
                        </select>
                        <button
                            disabled={!canAssign || !techId || assignMutation.isPending}
                            onClick={() => assignMutation.mutate()}
                            style={{
                                padding: "10px",
                                borderRadius: "var(--radius-button)",
                                border: "none",
                                backgroundColor: "var(--color-primary)",
                                color: "var(--color-onPrimary)",
                                fontWeight: 600,
                                fontSize: "14px",
                                cursor: "pointer",
                                opacity: !canAssign || !techId ? 0.5 : 1,
                            }}
                        >
                            {assignMutation.isPending ? "Assigning..." : "Assign Technician"}
                        </button>
                        {assignMutation.error && (
                            <div style={{ color: "var(--color-danger)", fontSize: "12px" }}>
                                {errorMessage(assignMutation.error)}
                            </div>
                        )}
                    </div>

                    {/* Priority Selector */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <label style={{ fontSize: "13px", fontWeight: 600 }}>Priority</label>
                        <select
                            disabled={isFinished}
                            value={priority}
                            onChange={(e) => {
                                const next = e.target.value as Priority;
                                setPriority(next);
                                priorityMutation.mutate(next);
                            }}
                            style={{
                                padding: "10px",
                                borderRadius: "var(--radius-input)",
                                border: "1px solid var(--color-border)",
                                backgroundColor: "var(--color-card)",
                                color: "var(--color-text)",
                                fontSize: "14px",
                            }}
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                        </select>
                    </div>

                    {/* Status Actions */}
                    {!isFinished && (
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px",
                                paddingTop: "12px",
                                borderTop: "1px solid var(--color-border)",
                            }}
                        >
                            {req.status === "resolved" && (
                                <>
                                    <button
                                        onClick={() => statusMutation.mutate("closed")}
                                        style={{
                                            padding: "10px",
                                            borderRadius: "var(--radius-button)",
                                            border: "none",
                                            backgroundColor: "var(--color-primary)",
                                            color: "var(--color-onPrimary)",
                                            fontWeight: 600,
                                            cursor: "pointer",
                                        }}
                                    >
                                        Mark Closed
                                    </button>
                                    <button
                                        onClick={() => statusMutation.mutate("in_progress")}
                                        style={{
                                            padding: "10px",
                                            borderRadius: "var(--radius-button)",
                                            border: "1px solid var(--color-primary)",
                                            backgroundColor: "var(--color-card)",
                                            color: "var(--color-primary)",
                                            fontWeight: 600,
                                            cursor: "pointer",
                                        }}
                                    >
                                        Reopen Request
                                    </button>
                                </>
                            )}
                            <button
                                onClick={() => statusMutation.mutate("cancelled")}
                                style={{
                                    padding: "10px",
                                    borderRadius: "var(--radius-button)",
                                    border: "1px solid var(--color-danger)",
                                    backgroundColor: "var(--color-card)",
                                    color: "var(--color-danger)",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                }}
                            >
                                Cancel Request
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}