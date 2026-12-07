import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ChevronLeft,
    ChevronRight,
    MapPin,
    Pencil,
    UserPlus,
    UsersRound,
    Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage, usersApi } from "../../api";
import { useAuth } from "../../lib/auth";
import {
    EmptyState,
    LoadingState,
    PageHeader,
    Panel,
    SearchField,
} from "../../components/ui";
import { formatAddress, type Role } from "../../lib/types";

const roleFilters: ("all" | Role)[] = [
    "all",
    "resident",
    "technician",
    "manager",
];
const pageSize = 10;

export function Users() {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [actionError, setActionError] = useState("");

    const {
        data: users = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["users"],
        queryFn: () => usersApi.list(),
    });

    const invalidateUsers = () => {
        setActionError("");
        queryClient.invalidateQueries({ queryKey: ["users"] });
    };
    const roleMutation = useMutation({
        mutationFn: ({ userId, role }: { userId: number; role: Role }) =>
            usersApi.updateRole(userId, role),
        onSuccess: invalidateUsers,
        onError: (error) => setActionError(errorMessage(error)),
    });

    const filteredUsers = useMemo(
        () =>
            users.filter((user) => {
                const matchesRole = roleFilter === "all" || user.role === roleFilter;
                const query = search.trim().toLowerCase();
                const matchesSearch =
                    !query ||
                    [
                        user.name,
                        user.email,
                        user.phone,
                        user.address?.city,
                        user.address?.area_locality,
                    ].some((value) => value?.toLowerCase().includes(query));
                return matchesRole && matchesSearch;
            }),
        [users, roleFilter, search],
    );
    const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
    const pageUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);
    const setQuery = (value: string) => {
        setSearch(value);
        setPage(1);
    };
    const technicians = users.filter((user) => user.role === "technician").length;
    const residents = users.filter((user) => user.role === "resident").length;

    if (isLoading) return <LoadingState label="Loading your people directory…" />;
    if (isError)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                Couldn’t load the users directory. Please try again.
            </div>
        );

    const roleSelect = (role: Role, userId: number, disabled: boolean) => (
        <select
            disabled={disabled || roleMutation.isPending}
            value={role}
            onChange={(event) =>
                roleMutation.mutate({ userId, role: event.target.value as Role })
            }
            aria-label="Change user role"
            className="field min-w-[125px] py-2 !text-[13px] capitalize"
        >
            <option value="resident">Resident</option>
            <option value="technician">Technician</option>
            <option value="manager">Manager</option>
        </select>
    );

    const editLink = (userId: number, className = "btn-secondary") => (
        <Link
            to={`/users/${userId}/edit`}
            className={`${className} no-underline`}
            aria-label="Edit technician"
        >
            <Pencil size={14} /> Edit
        </Link>
    );

    return (
        <div className="space-y-7">
            <PageHeader
                title="People & technicians"
                description="Manage your service network, register technicians, and keep team access up to date."
                actions={
                    <Link to="/users/technicians/new" className="btn-primary no-underline">
                        <UserPlus size={15} /> Add technician
                    </Link>
                }
            />

            <section
                aria-label="People summary"
                className="grid gap-3 sm:grid-cols-3"
            >
                {[
                    {
                        label: "Total people",
                        value: users.length,
                        icon: UsersRound,
                        tone: "text-brand bg-brand/10",
                    },
                    {
                        label: "Technicians",
                        value: technicians,
                        icon: Wrench,
                        tone: "text-sky-300 bg-sky-400/10",
                    },
                    {
                        label: "Residents",
                        value: residents,
                        icon: MapPin,
                        tone: "text-positive bg-positive/10",
                    },
                ].map(({ label, value, icon: Icon, tone }) => (
                    <article
                        key={label}
                        className="panel flex items-center justify-between p-4 sm:p-5"
                    >
                        <div>
                            <p className="text-[10px] font-semibold text-ink-muted">
                                {label}
                            </p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                                {value}
                            </p>
                        </div>
                        <span
                            className={`grid size-10 place-items-center rounded-xl ${tone}`}
                        >
                            <Icon size={18} />
                        </span>
                    </article>
                ))}
            </section>

            <Panel className="overflow-hidden">
                <div className="space-y-4 border-b border-line p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-ink">Directory</h2>
                            <p className="mt-1 text-[12px] text-ink-muted">
                                Change user roles or edit technician accounts.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                            <div className="flex gap-2 overflow-x-auto">
                                {roleFilters.map((role) => {
                                    const selected = roleFilter === role;
                                    const count =
                                        role === "all"
                                            ? users.length
                                            : users.filter((user) => user.role === role).length;
                                    return (
                                        <button
                                            key={role}
                                            type="button"
                                            onClick={() => {
                                                setRoleFilter(role);
                                                setPage(1);
                                            }}
                                            aria-pressed={selected}
                                            className={`shrink-0 rounded-lg border px-3 py-2 !text-[10px] font-semibold capitalize ${selected ? "border-brand/30 bg-brand/10 text-brand" : "border-line text-ink-muted hover:text-ink"}`}
                                        >
                                            {role === "all" ? "Everyone" : `${role}s`}{" "}
                                            <span className="ml-1 opacity-70">{count}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <SearchField
                                value={search}
                                onChange={setQuery}
                                placeholder="Search name, email or city…"
                                ariaLabel="Search users"
                            />
                        </div>
                    </div>
                </div>
                {actionError && (
                    <div
                        role="alert"
                        className="mx-5 mt-4 rounded-lg border border-negative/20 bg-negative/[.06] px-3 py-2 text-xs text-negative"
                    >
                        {actionError}
                    </div>
                )}
                {!pageUsers.length ? (
                    <EmptyState
                        title="No people found"
                        description="Try another search or role filter."
                    />
                ) : (
                    <>
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[900px] border-collapse text-left">
                                <thead>
                                    <tr className="table-head">
                                        <th className="px-5 py-3.5">Team member</th>
                                        <th className="px-4 py-3.5">Contact</th>
                                        <th className="px-4 py-3.5">Access role</th>
                                        <th className="px-4 py-3.5">Location / base</th>
                                        <th className="px-5 py-3.5">Status</th>
                                        <th className="px-5 py-3.5">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageUsers.map((person) => {
                                        const isSelf = person.id === currentUser?.id;
                                        return (
                                            <tr key={person.id} className="table-row">
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-[11px] font-bold text-brand">
                                                            {person.name.slice(0, 1).toUpperCase()}
                                                        </span>
                                                        <div>
                                                            <p className="text-xs font-semibold text-ink">
                                                                {person.name}
                                                                {isSelf && (
                                                                    <span className="ml-1.5 text-[9px] font-medium text-ink-muted">
                                                                        (you)
                                                                    </span>
                                                                )}
                                                            </p>
                                                            <p className="mt-1 text-[10px] text-ink-muted">
                                                                ID #{person.id}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <p className="text-xs text-ink">{person.email}</p>
                                                    <p className="mt-1 text-[10px] text-ink-muted">
                                                        {person.phone || "No phone number"}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-4">
                                                    {roleSelect(person.role, person.id, isSelf)}
                                                </td>
                                                <td className="max-w-[260px] px-4 py-4 text-[10px] leading-5 text-ink-muted">
                                                    {formatAddress(person.address) || "Not set"}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${person.is_active ? "text-positive" : "text-ink-muted"}`}
                                                    >
                                                        <span
                                                            className={`size-1.5 rounded-full ${person.is_active ? "bg-positive" : "bg-ink-muted"}`}
                                                        />
                                                        {person.is_active ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4">
                                                    {person.role === "technician" && editLink(person.id)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <div className="divide-y divide-line md:hidden">
                            {pageUsers.map((person) => (
                                <article key={person.id} className="space-y-3 p-4">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-xs font-bold text-brand">
                                            {person.name.slice(0, 1).toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-semibold text-ink">
                                                {person.name}
                                                {person.id === currentUser?.id && " (you)"}
                                            </p>
                                            <p className="truncate text-[10px] text-ink-muted">
                                                {person.email}
                                            </p>
                                        </div>
                                        <span
                                            className={`size-2 rounded-full ${person.is_active ? "bg-positive" : "bg-ink-muted"}`}
                                            title={person.is_active ? "Active" : "Inactive"}
                                        />
                                    </div>
                                    <p className="text-[10px] leading-5 text-ink-muted">
                                        {formatAddress(person.address) || "No location set"}
                                        {person.phone && ` · ${person.phone}`}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        {roleSelect(
                                            person.role,
                                            person.id,
                                            person.id === currentUser?.id,
                                        )}
                                        {person.role === "technician" && editLink(person.id, "btn-secondary")}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}
                <div className="flex items-center justify-between border-t border-line px-4 py-4 sm:px-5">
                    <span className="text-[10px] text-ink-muted">
                        Showing {filteredUsers.length ? (page - 1) * pageSize + 1 : 0}–
                        {Math.min(page * pageSize, filteredUsers.length)} of{" "}
                        {filteredUsers.length}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            className="btn-secondary !size-8 !min-h-8 !p-0"
                            disabled={page <= 1}
                            onClick={() => setPage((value) => Math.max(1, value - 1))}
                            aria-label="Previous page"
                        >
                            <ChevronLeft size={14} />
                        </button>
                        <span className="text-[10px] text-ink-muted">
                            {page} / {pageCount}
                        </span>
                        <button
                            className="btn-secondary !size-8 !min-h-8 !p-0"
                            disabled={page >= pageCount}
                            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                            aria-label="Next page"
                        >
                            <ChevronRight size={14} />
                        </button>
                    </div>
                </div>
            </Panel>
        </div>
    );
}
