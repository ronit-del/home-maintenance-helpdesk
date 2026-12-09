import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import * as Icons from "lucide-react";
import { Link } from "react-router-dom";
import { requestsApi } from "../../api/requests";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import {
    EmptyState,
    LoadingState,
    PageHeader,
    Panel,
} from "../../components/ui";
import { formatCurrency } from "../../lib/types";

const StatusChart = lazy(() =>
    import("../../components/StatusChart").then((module) => ({
        default: module.StatusChart,
    })),
);

const stages = [
    { key: "open", name: "Open", color: "#81c7f5" },
    { key: "assigned", name: "Assigned", color: "#a5a9ff" },
    { key: "in_progress", name: "In progress", color: "#eabe68" },
    { key: "resolved", name: "Resolved", color: "#72d49a" },
    { key: "reopened", name: "Re opened", color: "#cdd472" },
    { key: "closed", name: "Closed", color: "#849087" },
    { key: "cancelled", name: "Cancelled", color: "#f18282" },
] as const;

const compactDate = (date: string) =>
    new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
        new Date(date),
    );

export function Overview() {
    const {
        data: requests = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestsApi.list(100),
    });

    if (isLoading)
        return <LoadingState label="Loading your operations overview…" />;
    if (isError)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                Couldn’t load the dashboard. Refresh the page to try again.
            </div>
        );

    const total = requests.length;
    const open = requests.filter((request) => request.status === "open").length;
    const active = requests.filter((request) =>
        ["assigned", "in_progress"].includes(request.status),
    ).length;
    const completed = requests.filter((request) =>
        ["resolved", "closed"].includes(request.status),
    ).length;
    const attention = requests.filter(
        (request) => request.status === "open" || Boolean(request.decline_reason),
    );
    const chartData = stages.map((stage) => ({
        name: stage.name,
        count: requests.filter((request) => request.status === stage.key).length,
        fill: stage.color,
    }));
    const stats = [
        {
            label: "Total requests",
            value: total,
            note: "Across all locations",
            icon: Icons.ClipboardList,
            accent: "text-brand",
            tone: "bg-brand/10",
        },
        {
            label: "Needs assignment",
            value: open,
            note: "Awaiting a technician",
            icon: Icons.AlertCircle,
            accent: "text-warning",
            tone: "bg-warning/10",
        },
        {
            label: "In progress",
            value: active,
            note: "Assigned and underway",
            icon: Icons.Wrench,
            accent: "text-sky-300",
            tone: "bg-sky-400/10",
        },
        {
            label: "Resolved",
            value: completed,
            note: "Completed requests",
            icon: Icons.CheckCircle2,
            accent: "text-positive",
            tone: "bg-positive/10",
        },
    ];
    const recent = [...requests]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, 6);

    return (
        <div className="space-y-7 sm:space-y-8">
            <PageHeader
                title="Your operations, at a glance."
                description="Keep an eye on incoming maintenance, technician assignments, and what needs attention."
            />

            <section
                aria-label="Request summary"
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
                {stats.map(({ label, value, note, icon: Icon, accent, tone }) => (
                    <article
                        key={label}
                        className="panel group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-1 hover:border-brand/25"
                    >
                        <span className="absolute -right-7 -top-8 size-24 rounded-full bg-white/[0.025] transition group-hover:scale-125" />
                        <div className="relative flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-ink-muted">{label}</p>
                                <p className="mt-4 text-2xl font-semibold tracking-tight text-ink">
                                    {value}
                                </p>
                            </div>
                            <span
                                className={`grid size-10 place-items-center rounded-xl ${tone} ${accent}`}
                            >
                                <Icon size={18} />
                            </span>
                        </div>
                        <p className="relative mt-3 text-[11px] text-ink-muted">{note}</p>
                    </article>
                ))}
            </section>

            <section className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                <Panel className="p-5 sm:p-6">
                    <div className="mb-5 flex items-start justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-ink">Request status</h2>
                            <p className="mt-1 text-xs text-ink-muted">
                                Live distribution across the current workload
                            </p>
                        </div>
                        <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[10px] font-semibold text-ink-muted">
                            {total} requests
                        </span>
                    </div>
                    {total ? (
                        <Suspense
                            fallback={
                                <div className="h-[245px] animate-pulse rounded-xl bg-white/[.025]" />
                            }
                        >
                            <StatusChart data={chartData} />
                        </Suspense>
                    ) : (
                        <EmptyState
                            title="No requests yet"
                            description="New maintenance requests will show up here once received."
                        />
                    )}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
                        {stages.map((stage) => (
                            <span
                                key={stage.key}
                                className="flex items-center gap-1.5 text-[10px] text-ink-muted"
                            >
                                <span
                                    className="size-1.5 rounded-full"
                                    style={{ backgroundColor: stage.color }}
                                />
                                {stage.name}
                            </span>
                        ))}
                    </div>
                </Panel>

                <Panel className="p-5 sm:p-6">
                    <div className="mb-5 flex items-start justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-ink">
                                Needs attention
                            </h2>
                            <p className="mt-1 text-xs text-ink-muted">
                                Unassigned or declined requests
                            </p>
                        </div>
                        <span className="grid size-8 place-items-center rounded-lg bg-warning/10 text-warning">
                            <Icons.Clock3 size={16} />
                        </span>
                    </div>
                    <div className="mb-5 flex items-end gap-2">
                        <span className="text-3xl font-semibold tracking-tight text-ink">
                            {attention.length}
                        </span>
                        <span className="mb-1.5 flex items-center gap-1 text-[10px] text-ink-muted">
                            <Icons.ArrowDownRight size={13} className="text-warning" />{" "}
                            require review
                        </span>
                    </div>
                    {attention.length ? (
                        <div className="space-y-1">
                            {attention.slice(0, 4).map((request) => (
                                <Link
                                    key={request.id}
                                    to={`/requests/${request.id}`}
                                    className="group flex items-center justify-between gap-3 rounded-xl px-2 py-3 no-underline transition hover:bg-white/[0.035]"
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-semibold text-ink group-hover:text-brand">
                                            {request.title}
                                        </span>
                                        <span className="mt-1 block truncate text-[10px] text-ink-muted">
                                            {request.address.city} · {compactDate(request.created_at)}
                                        </span>
                                    </span>
                                    <PriorityBadge priority={request.priority} />
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-positive/15 bg-positive/[0.04] p-4 text-xs text-positive">
                            Everything is assigned. Nice work.
                        </div>
                    )}
                    <Link
                        to="/requests"
                        className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand no-underline hover:gap-3"
                    >
                        Review all requests <Icons.ArrowRight size={14} />
                    </Link>
                </Panel>
            </section>

            <Panel className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div>
                        <h2 className="text-sm font-semibold text-ink">Recent requests</h2>
                        <p className="mt-1 text-xs text-ink-muted">
                            Latest activity across your service network
                        </p>
                    </div>
                    <Link
                        to="/requests"
                        className="btn-secondary min-h-9 self-start !px-3 text-xs no-underline sm:self-auto"
                    >
                        View all <Icons.ArrowRight size={14} />
                    </Link>
                </div>
                {!recent.length ? (
                    <EmptyState
                        title="No recent requests"
                        description="There are no maintenance requests to display yet."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[690px] border-collapse text-left">
                            <thead>
                                <tr className="table-head">
                                    <th className="px-6 py-3">Request</th>
                                    <th className="px-4 py-3">Location</th>
                                    <th className="px-4 py-3">Priority</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Estimate</th>
                                    <th className="px-6 py-3 text-right">Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent.map((request) => (
                                    <tr key={request.id} className="table-row">
                                        <td className="max-w-[240px] px-6 py-4">
                                            <Link
                                                to={`/requests/${request.id}`}
                                                className="block truncate text-xs font-semibold text-ink no-underline hover:text-brand"
                                            >
                                                {request.title}
                                            </Link>
                                            <span className="mt-1 block text-[10px] text-ink-muted">
                                                #{request.id} · {request.category.name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-xs text-ink-muted">
                                            {request.address.area_locality}, {request.address.city}
                                        </td>
                                        <td className="px-4 py-4">
                                            <PriorityBadge priority={request.priority} />
                                        </td>
                                        <td className="px-4 py-4">
                                            <StatusBadge status={request.status} />
                                        </td>
                                        <td className="px-4 py-4 text-xs font-semibold text-ink">
                                            {formatCurrency(request.estimated_total)}
                                        </td>
                                        <td className="px-6 py-4 text-right text-[10px] text-ink-muted">
                                            {compactDate(request.created_at)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Panel>
        </div>
    );
}
