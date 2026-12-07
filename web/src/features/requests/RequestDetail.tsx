import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ArrowLeft,
    BadgeCheck,
    CalendarClock,
    MapPin,
    Phone,
    UserRound,
    Wrench,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { errorMessage, requestsApi, usersApi } from "../../api";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import { LoadingState, PageHeader, Panel } from "../../components/ui";
import { formatAddress, formatCurrency, type Priority, type Status } from "../../lib/types";

export function RequestDetail() {
    const { id } = useParams<{ id: string }>();
    const queryClient = useQueryClient();
    const [controlEdits, setControlEdits] = useState<{
        requestId: number;
        updatedAt: string;
        techId: string;
        priority: Priority;
    } | null>(null);

    const { data: req, isLoading, isError } = useQuery({
        queryKey: ["requests", id],
        queryFn: () => requestsApi.getById(id!),
        enabled: Boolean(id),
    });
    const { data: technicians = [] } = useQuery({
        queryKey: ["users", "technician"],
        queryFn: () => usersApi.list("technician"),
    });

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["requests"] });
    const currentEdits =
        req && controlEdits?.requestId === req.id && controlEdits.updatedAt === req.updated_at
            ? controlEdits
            : null;

    const techId = currentEdits?.techId ?? (req?.assigned_to_id ? String(req.assigned_to_id) : "");
    const priority = currentEdits?.priority ?? req?.priority ?? "medium";

    const assignMutation = useMutation({
        mutationFn: () => requestsApi.assign(id!, Number(techId)),
        onSuccess: () => {
            setControlEdits(null);
            invalidate();
        },
    });

    const priorityMutation = useMutation({
        mutationFn: (newPriority: Priority) => requestsApi.updatePriority(id!, newPriority),
        onSuccess: () => {
            setControlEdits(null);
            invalidate();
        },
    });

    const statusMutation = useMutation({
        mutationFn: (status: Status) => requestsApi.updateStatus(id!, status),
        onSuccess: () => {
            setControlEdits(null);
            invalidate();
        },
    });

    if (isLoading) return <LoadingState label="Loading request details…" />;
    if (isError || !req)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                This request could not be loaded.
            </div>
        );

    const canAssign = ["open", "assigned", "in_progress"].includes(req.status);
    const isFinished = ["closed", "cancelled"].includes(req.status);
    const sortedTechnicians = technicians.slice().sort((a, b) => {
        const aMatch = a.address?.city?.toLowerCase() === req.address.city.toLowerCase() ? 1 : 0;
        const bMatch = b.address?.city?.toLowerCase() === req.address.city.toLowerCase() ? 1 : 0;
        return bMatch - aMatch;
    });

    return (
        <div className="space-y-7">
            <PageHeader
                title={req.title}
                description={`Created ${new Date(req.created_at).toLocaleString()} · ${req.address.city}`}
                actions={
                    <div className="flex justify-between gap-2">
                        <div className="flex gap-2">
                            <PriorityBadge priority={req.priority} />
                            <StatusBadge status={req.status} />
                        </div>
                        <div className="flex gap-2">
                            <Link to="/requests" className="btn-secondary no-underline">
                                <ArrowLeft size={15} /> Back to requests
                            </Link>
                        </div>
                    </div>
                }
            />

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.8fr)]">
                <div className="space-y-4">
                    <Panel className="overflow-hidden">
                        <div className="border-b border-line px-5 py-5 sm:px-6">
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-ink-muted">
                                <span className="grid size-7 place-items-center rounded-lg bg-brand/10 text-brand">
                                    <Wrench size={14} />
                                </span>
                                Issue summary
                            </div>
                            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink-muted">
                                {req.description || "No additional description was provided."}
                            </p>
                        </div>
                        <div className="grid gap-0 sm:grid-cols-3">
                            <div className="border-b border-line px-5 py-4 sm:border-b-0 sm:border-r sm:px-6">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Service
                                </span>
                                <p className="mt-2 text-xs font-semibold text-ink">
                                    {req.category.name}
                                </p>
                                {req.subcategory && (
                                    <p className="mt-1 text-[10px] text-ink-muted">
                                        {req.subcategory.name} · {req.quantity}{" "}
                                        {req.subcategory.unit_label}
                                    </p>
                                )}
                            </div>
                            <div className="border-b border-line px-5 py-4 sm:border-b-0 sm:border-r sm:px-6">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Estimated total
                                </span>
                                <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-brand">
                                    {/* <CircleDollarSign size={15} /> */}
                                    {formatCurrency(req.estimated_total)}
                                </p>
                            </div>
                            <div className="px-5 py-4 sm:px-6">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                    Quantity
                                </span>
                                <p className="mt-2 text-sm font-semibold text-ink">
                                    {req.quantity}{" "}
                                    <span className="text-xs font-normal text-ink-muted">
                                        {req.subcategory?.unit_label ?? "unit(s)"}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </Panel>

                    <Panel className="p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-ink">
                            <MapPin size={16} className="text-brand" /> Service location &
                            contact
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-xl border border-line bg-canvas p-4">
                                <p className="text-[9px] font-bold uppercase tracking-[.12em] text-ink-muted">
                                    Service address
                                </p>
                                <p className="mt-2 text-xs leading-6 text-ink">
                                    {formatAddress(req.address)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-line bg-canvas p-4">
                                <p className="text-[9px] font-bold uppercase tracking-[.12em] text-ink-muted">
                                    Resident contact
                                </p>
                                <p className="mt-2 flex items-center gap-2 text-xs text-ink">
                                    <Phone size={13} className="text-ink-muted" />
                                    {req.contact_phone || "No phone number provided"}
                                </p>
                            </div>
                        </div>
                    </Panel>

                    {req.selected_addons.length > 0 && (
                        <Panel className="p-5 sm:p-6">
                            <h2 className="mb-4 text-sm font-semibold text-ink">
                                Selected add-ons
                            </h2>
                            <div className="divide-y divide-line">
                                {req.selected_addons.map((addon) => (
                                    <div
                                        key={addon.id}
                                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <span className="text-xs text-ink">{addon.name}</span>
                                        <span className="text-xs font-semibold text-ink">
                                            {formatCurrency(addon.price)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </Panel>
                    )}

                    {req.decline_reason && (
                        <div
                            role="status"
                            className="rounded-2xl border border-negative/20 bg-negative/[.06] p-4 text-xs leading-5 text-negative"
                        >
                            <strong>Technician declined this request:</strong>{" "}
                            {req.decline_reason}
                        </div>
                    )}
                </div>

                <Panel className="overflow-hidden">
                    <div className="border-b border-line px-5 py-5">
                        <p className="eyebrow">Coordinator tools</p>
                        <h2 className="mt-2 text-base font-semibold text-ink">
                            Manage request
                        </h2>
                        <p className="mt-1 text-xs text-ink-muted">
                            Route this job and keep the status up to date.
                        </p>
                    </div>
                    <div className="space-y-5 p-5">
                        <div className="space-y-2.5">
                            <label className="field-label" htmlFor="assign-technician">
                                <span>Assign technician</span>
                            </label>
                            <div className="relative">
                                <UserRound
                                    size={15}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                                />
                                <select
                                    id="assign-technician"
                                    disabled={!canAssign}
                                    value={techId}
                                    onChange={(event) =>
                                        setControlEdits({
                                            requestId: req.id,
                                            updatedAt: req.updated_at,
                                            techId: event.target.value,
                                            priority,
                                        })
                                    }
                                    className="field pl-9 !text-[13px]"
                                >
                                    <option value="">Select a technician</option>
                                    {sortedTechnicians.map((technician) => {
                                        const sameCity =
                                            technician.address?.city?.toLowerCase() ===
                                            req.address.city.toLowerCase();
                                        return (
                                            <option key={technician.id} value={technician.id}>
                                                {technician.name} ·{" "}
                                                {technician.address?.city ?? "No city"}
                                                {sameCity ? " · Nearby" : ""}
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                            <button
                                className="btn-primary w-full"
                                disabled={!canAssign || !techId || assignMutation.isPending}
                                onClick={() => assignMutation.mutate()}
                            >
                                {assignMutation.isPending ? "Assigning…" : "Assign technician"}
                            </button>
                            {!canAssign && (
                                <p className="text-[10px] text-ink-muted">
                                    This request is no longer available for assignment.
                                </p>
                            )}
                        </div>

                        <div className="space-y-2.5 border-t border-line pt-5">
                            <label className="field-label" htmlFor="request-priority">
                                <span>Priority level</span>
                            </label>
                            <select
                                id="request-priority"
                                disabled={isFinished || priorityMutation.isPending}
                                value={priority}
                                onChange={(event) => {
                                    const next = event.target.value as Priority;
                                    setControlEdits({
                                        requestId: req.id,
                                        updatedAt: req.updated_at,
                                        techId,
                                        priority: next,
                                    });
                                    priorityMutation.mutate(next);
                                }}
                                className="field capitalize !text-[13px]"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>

                        {req.accepted_at && (
                            <div className="flex items-start gap-2 rounded-xl border border-positive/15 bg-positive/[.05] p-3 text-[10px] leading-5 text-positive">
                                <BadgeCheck size={15} className="mt-0.5 shrink-0" />
                                Accepted by technician on{" "}
                                {new Date(req.accepted_at).toLocaleString()}
                            </div>
                        )}
                        <div className="flex items-center gap-2 text-[10px] text-ink-muted">
                            <CalendarClock size={14} /> Last updated{" "}
                            {new Date(req.updated_at).toLocaleString()}
                        </div>

                        {assignMutation.error && (
                            <p role="alert" className="text-xs text-negative">
                                {errorMessage(assignMutation.error)}
                            </p>
                        )}
                        {priorityMutation.error && (
                            <p role="alert" className="text-xs text-negative">
                                {errorMessage(priorityMutation.error)}
                            </p>
                        )}
                        {statusMutation.error && (
                            <p role="alert" className="text-xs text-negative">
                                {errorMessage(statusMutation.error)}
                            </p>
                        )}
                        {!isFinished && (
                            <div className="space-y-2 border-t border-line pt-5">
                                {req.status === "resolved" && (
                                    <>
                                        <button
                                            className="btn-primary w-full"
                                            disabled={statusMutation.isPending}
                                            onClick={() => statusMutation.mutate("closed")}
                                        >
                                            Mark as closed
                                        </button>
                                        <button
                                            className="btn-secondary w-full"
                                            disabled={statusMutation.isPending}
                                            onClick={() => statusMutation.mutate("in_progress")}
                                        >
                                            Reopen request
                                        </button>
                                    </>
                                )}
                                <button
                                    className="btn-secondary w-full !border-negative/20 !text-negative hover:!bg-negative/5"
                                    disabled={statusMutation.isPending}
                                    onClick={() => statusMutation.mutate("cancelled")}
                                >
                                    {statusMutation.isPending ? "Updating…" : "Cancel request"}
                                </button>
                            </div>
                        )}
                    </div>
                </Panel>
            </div>
        </div>
    );
}
