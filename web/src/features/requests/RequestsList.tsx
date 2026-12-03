import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
    ArrowDownUp,
    ChevronLeft,
    ChevronRight,
    MapPin,
    SlidersHorizontal,
} from "lucide-react";
import { Link } from "react-router-dom";
import { requestsApi, usersApi } from "../../api";
import { PriorityBadge, StatusBadge } from "../../components/Badges";
import {
    EmptyState,
    LoadingState,
    PageHeader,
    Panel,
    SearchField,
} from "../../components/ui";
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
const pageSize = 10;

export function RequestsList() {
    const [filter, setFilter] = useState<"all" | Status>("all");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<"newest" | "oldest" | "estimate">("newest");
    const [page, setPage] = useState(1);

    const {
        data: requests = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestsApi.list(100),
    });
    const { data: users = [] } = useQuery({
        queryKey: ["users"],
        queryFn: () => usersApi.list(),
    });
    const techMap = new Map(users.map((user) => [user.id, user.name]));

    const filtered = useMemo(
        () =>
            requests
                .filter((request) => {
                    const matchesStatus = filter === "all" || request.status === filter;
                    const query = search.trim().toLowerCase();
                    const matchesSearch =
                        !query ||
                        [
                            request.title,
                            request.category.name,
                            request.subcategory?.name,
                            request.address.area_locality,
                            request.address.city,
                            request.address.postal_code,
                            String(request.id),
                        ].some((value) => value?.toLowerCase().includes(query));
                    return matchesStatus && matchesSearch;
                })
                .sort((a, b) =>
                    sort === "estimate"
                        ? Number(b.estimated_total) - Number(a.estimated_total)
                        : sort === "oldest"
                            ? Date.parse(a.created_at) - Date.parse(b.created_at)
                            : Date.parse(b.created_at) - Date.parse(a.created_at),
                ),
        [requests, filter, search, sort],
    );

    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);
    const setStatusFilter = (status: "all" | Status) => {
        setFilter(status);
        setPage(1);
    };
    const setQuery = (query: string) => {
        setSearch(query);
        setPage(1);
    };

    if (isLoading) return <LoadingState label="Loading maintenance requests…" />;
    if (isError)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                Couldn’t load requests. Please try again.
            </div>
        );

    return (
        <div className="space-y-7">
            <PageHeader
                title="Maintenance requests"
                description="Track each service request from intake to completion, and keep the right technician on the job."
                actions={
                    <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink-muted">
                        <SlidersHorizontal size={15} /> {requests.length} total records
                    </span>
                }
            />

            <Panel className="overflow-hidden">
                <div className="space-y-3 border-b border-line p-4 sm:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <SearchField
                            value={search}
                            onChange={setQuery}
                            placeholder="Search title, location or ID…"
                            ariaLabel="Search requests"
                        />
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                            <label className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-ink-muted md:justify-end">
                                <ArrowDownUp size={14} aria-hidden="true" />
                                <select
                                    className="field min-w-[145px] py-2.5 text-xs font-medium normal-case tracking-normal"
                                    value={sort}
                                    onChange={(event) => {
                                        setSort(event.target.value as typeof sort);
                                        setPage(1);
                                    }}
                                >
                                    <option value="newest">Newest first</option>
                                    <option value="oldest">Oldest first</option>
                                    <option value="estimate">Highest estimate</option>
                                </select>
                            </label>
                            <label className="relative flex w-fit items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-ink-muted">
                                <SlidersHorizontal size={14} aria-hidden="true" />
                                <select
                                    className="field min-w-[185px] py-2.5 text-xs font-medium normal-case tracking-normal"
                                    value={filter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value as "all" | Status)
                                    }
                                    aria-label="Filter requests by status"
                                >
                                    {statuses.map((status) => {
                                        const count =
                                            status === "all"
                                                ? requests.length
                                                : requests.filter(
                                                    (request) => request.status === status,
                                                ).length;
                                        return (
                                            <option key={status} value={status}>
                                                {status === "all"
                                                    ? "All statuses"
                                                    : status.replace("_", " ")}{" "}
                                                ({count})
                                            </option>
                                        );
                                    })}
                                </select>
                            </label>
                        </div>
                    </div>
                </div>

                {pageItems.length === 0 ? (
                    <EmptyState
                        title="No matching requests"
                        description="Try changing the status filter or search terms."
                    />
                ) : (
                    <>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full min-w-[1040px] border-collapse text-left">
                                <thead>
                                    <tr className="table-head">
                                        <th className="px-5 py-3.5">Request</th>
                                        <th className="px-4 py-3.5">Location</th>
                                        <th className="px-4 py-3.5">Estimate</th>
                                        <th className="px-4 py-3.5">Priority</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-4 py-3.5">Technician</th>
                                        <th className="px-5 py-3.5 text-right">Manage</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageItems.map((request) => (
                                        <tr key={request.id} className="table-row">
                                            <td className="max-w-[280px] px-5 py-4">
                                                <Link
                                                    to={`/requests/${request.id}`}
                                                    className="block truncate text-xs font-semibold text-ink no-underline hover:text-brand"
                                                >
                                                    {request.title}
                                                </Link>
                                                <span className="mt-1 block truncate text-[10px] text-ink-muted">
                                                    #{request.id} · {request.category.name}
                                                    {request.subcategory
                                                        ? ` / ${request.subcategory.name}`
                                                        : ""}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className="flex items-center gap-1.5 text-xs text-ink">
                                                    <MapPin
                                                        size={12}
                                                        className="shrink-0 text-ink-muted"
                                                    />
                                                    {request.address.area_locality},{" "}
                                                    {request.address.city}
                                                </span>
                                                <span className="ml-[18px] mt-1 block text-[10px] text-ink-muted">
                                                    {request.address.postal_code}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-xs font-semibold text-ink">
                                                {formatCurrency(request.estimated_total)}
                                            </td>
                                            <td className="px-4 py-4">
                                                <PriorityBadge priority={request.priority} />
                                            </td>
                                            <td className="px-4 py-4">
                                                <StatusBadge status={request.status} />
                                            </td>
                                            <td className="px-4 py-4 text-xs text-ink-muted">
                                                {request.assigned_to_id
                                                    ? (techMap.get(request.assigned_to_id) ??
                                                        `#${request.assigned_to_id}`)
                                                    : "Unassigned"}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <Link
                                                    to={`/requests/${request.id}`}
                                                    className="btn-secondary min-h-8 !px-3 text-[10px] no-underline"
                                                >
                                                    View request
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="divide-y divide-line lg:hidden">
                            {pageItems.map((request) => (
                                <article key={request.id} className="space-y-3 p-4 sm:p-5">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <Link
                                                to={`/requests/${request.id}`}
                                                className="block truncate text-sm font-semibold text-ink no-underline"
                                            >
                                                {request.title}
                                            </Link>
                                            <p className="mt-1 text-[10px] text-ink-muted">
                                                #{request.id} · {request.category.name}
                                            </p>
                                        </div>
                                        <PriorityBadge priority={request.priority} />
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="flex items-center gap-1 text-[10px] text-ink-muted">
                                            <MapPin size={12} /> {request.address.area_locality},{" "}
                                            {request.address.city}
                                        </span>
                                        <StatusBadge status={request.status} />
                                    </div>
                                    <div className="flex items-center justify-between border-t border-line pt-3">
                                        <span className="text-xs font-semibold text-ink">
                                            {formatCurrency(request.estimated_total)}
                                        </span>
                                        <Link
                                            to={`/requests/${request.id}`}
                                            className="btn-quiet !min-h-8 text-brand no-underline"
                                        >
                                            Review request <ChevronRight size={14} />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}

                <div className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <span className="text-[10px] text-ink-muted">
                        Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–
                        {Math.min(page * pageSize, filtered.length)} of {filtered.length}{" "}
                        requests
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            className="btn-secondary !size-8 !min-h-8 !p-0"
                            disabled={page <= 1}
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            aria-label="Previous page"
                        >
                            <ChevronLeft size={15} />
                        </button>
                        <span className="min-w-14 text-center text-[10px] font-semibold text-ink-muted">
                            Page {page} / {pageCount}
                        </span>
                        <button
                            className="btn-secondary !size-8 !min-h-8 !p-0"
                            disabled={page >= pageCount}
                            onClick={() =>
                                setPage((current) => Math.min(pageCount, current + 1))
                            }
                            aria-label="Next page"
                        >
                            <ChevronRight size={15} />
                        </button>
                    </div>
                </div>
            </Panel>
        </div>
    );
}
