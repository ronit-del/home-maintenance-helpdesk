import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Edit,
    Edit3,
    Eye,
    Layers3,
    Plus,
    Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { catalogApi, errorMessage } from "../../api";
import {
    EmptyState,
    LoadingState,
    PageHeader,
    Panel,
    SearchField,
} from "../../components/ui";
import { ServiceIcon } from "./ServiceIcon";
import type { Category } from "../../lib/types";

type CategoryFilter = "all" | "active" | "inactive";
const pageSize = 8;

export function ServicesCatalog() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<CategoryFilter>("all");
    const [page, setPage] = useState(1);
    const [actionError, setActionError] = useState("");

    const {
        data: categories = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: () => catalogApi.getCategories(true),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteCategory(id),
        onSuccess: (_data, id) => {
            queryClient.setQueryData<Category[]>(["catalog", "categories"], (items) =>
                items?.filter((item) => item.id !== id),
            );
            queryClient.invalidateQueries({ queryKey: ["catalog"] });
            setActionError("");
        },
        onError: (error) => setActionError(errorMessage(error)),
    });

    const filtered = useMemo(
        () =>
            categories.filter((category) => {
                const query = search.trim().toLowerCase();
                const matchesSearch =
                    !query ||
                    category.name.toLowerCase().includes(query) ||
                    (category.description ?? "").toLowerCase().includes(query);
                const matchesStatus =
                    statusFilter === "all" ||
                    category.is_active === (statusFilter === "active");
                return matchesSearch && matchesStatus;
            }),
        [categories, search, statusFilter],
    );
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const pageCategories = filtered.slice((page - 1) * pageSize, page * pageSize);
    const changeSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };
    const changeStatus = (value: CategoryFilter) => {
        setStatusFilter(value);
        setPage(1);
    };
    const counts = {
        active: categories.filter((category) => category.is_active).length,
        inactive: categories.filter((category) => !category.is_active).length,
        subcategories: categories.reduce(
            (total, category) => total + category.subcategories.length,
            0,
        ),
        activeSubcategories: categories.reduce(
            (total, category) =>
                total +
                category.subcategories.filter((subcategory) => subcategory.is_active)
                    .length,
            0,
        ),
        addons: categories.reduce(
            (total, category) => total + category.addons.length,
            0,
        ),
        activeAddons: categories.reduce(
            (total, category) =>
                total + category.addons.filter((addon) => addon.is_active).length,
            0,
        ),
    };

    if (isLoading)
        return <LoadingState label="Loading your service categories…" />;
    if (isError)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                Couldn’t load categories. Please try again.
            </div>
        );

    const removeCategory = (category: Category) => {
        if (
            window.confirm(
                `Delete "${category.name}" and all ${category.subcategories.length} subcategories and ${category.addons.length} add-ons? This cannot be undone.`,
            )
        ) {
            deleteMutation.mutate(category.id);
        }
    };

    return (
        <div className="space-y-7">
            <PageHeader
                title="Service management"
                description="Organize the services customers can book. Create a category, then its subcategories and add-ons."
                actions={
                    <Link to="/services/new" className="btn-primary no-underline">
                        <Plus size={15} /> Add category
                    </Link>
                }
            />

            <section className="grid gap-3 sm:grid-cols-3">
                {[
                    {
                        label: "Main categories",
                        value: categories.length,
                        active: counts.active,
                        inactive: counts.inactive,
                        icon: Layers3,
                    },
                    {
                        label: "Subcategories",
                        value: counts.subcategories,
                        active: counts.activeSubcategories,
                        inactive: counts.subcategories - counts.activeSubcategories,
                        icon: Layers3,
                    },
                    {
                        label: "Available add-ons",
                        value: counts.addons,
                        active: counts.activeAddons,
                        inactive: counts.addons - counts.activeAddons,
                        icon: Plus,
                    },
                ].map(({ label, value, active, inactive, icon: Icon }) => (
                    <article
                        key={label}
                        className="panel flex items-center justify-between p-4 sm:p-5"
                    >
                        <div>
                            <p className="text-[10px] font-semibold text-ink-muted">
                                {label}
                            </p>
                            <p className="mt-1.5 text-xl font-semibold tracking-tight text-ink">
                                {value}
                            </p>
                            <p className="mt-1 text-[9px] text-ink-muted">
                                <span className="text-positive">{active} active</span>
                                <span className="px-1.5">·</span>
                                <span>{inactive} inactive</span>
                            </p>
                        </div>
                        <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand">
                            <Icon size={18} />
                        </span>
                    </article>
                ))}
            </section>

            {actionError && (
                <p
                    role="alert"
                    className="rounded-xl border border-negative/20 bg-negative/[.06] px-4 py-3 text-xs leading-5 text-negative"
                >
                    {actionError}
                </p>
            )}

            <Panel className="overflow-hidden">
                <div className="space-y-4 border-b border-line p-4 sm:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-ink">
                                Main categories
                            </h2>
                            <p className="mt-1 text-[10px] text-ink-muted">
                                {counts.active} active <span className="px-1 text-line">·</span>{" "}
                                {categories.length - counts.active} inactive
                            </p>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                            <div className="flex gap-2">
                                {(
                                    [
                                        ["all", "All categories", categories.length],
                                        ["active", "Active", counts.active],
                                        ["inactive", "Inactive", categories.length - counts.active],
                                    ] as const
                                ).map(([key, label, count]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => changeStatus(key)}
                                        aria-pressed={statusFilter === key}
                                        className={`rounded-lg border px-3 py-2 !text-[13px] font-semibold transition ${statusFilter === key ? "border-brand/30 bg-brand/10 text-brand" : "border-line text-ink-muted hover:text-ink"}`}
                                    >
                                        {label} <span className="ml-1 opacity-70">{count}</span>
                                    </button>
                                ))}
                            </div>
                            <SearchField
                                value={search}
                                onChange={changeSearch}
                                placeholder="Search categories…"
                                ariaLabel="Search categories"
                            />
                        </div>
                    </div>
                </div>

                {!pageCategories.length ? (
                    categories.length === 0 ? (
                        <div className="px-4 py-5">
                            <EmptyState
                                title="Your service catalog starts here"
                                description="Create your first main category, then add subcategories and add-ons."
                            />
                            <div className="flex justify-center pb-5">
                                <Link to="/services/new" className="btn-primary no-underline">
                                    <Plus size={15} /> Add your first category
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <EmptyState
                            title="No categories match"
                            description="Try a different search or status filter."
                        />
                    )
                ) : (
                    <>
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full min-w-[970px] border-collapse text-left">
                                <thead>
                                    <tr className="table-head">
                                        <th className="px-5 py-3.5">Category</th>
                                        <th className="px-4 py-3.5">Subcategories</th>
                                        <th className="px-4 py-3.5">Add-ons</th>
                                        <th className="px-4 py-3.5">Status</th>
                                        <th className="px-5 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageCategories.map((category) => (
                                        <tr key={category.id} className="table-row">
                                            <td className="max-w-[390px] px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand/15 bg-brand/10 text-brand">
                                                        <ServiceIcon name={category.icon} />
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-xs font-semibold text-ink">
                                                            {category.name}
                                                        </span>
                                                        <span className="mt-1 block truncate text-[10px] text-ink-muted">
                                                            {category.description || "No description"}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[10px] font-semibold text-ink">
                                                    {category.subcategories.length}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[10px] font-semibold text-ink">
                                                    {category.addons.length}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold ${category.is_active ? "bg-positive/10 text-positive" : "bg-white/5 text-ink-muted"}`}
                                                >
                                                    <span
                                                        className={`size-1.5 rounded-full ${category.is_active ? "bg-positive" : "bg-ink-muted"}`}
                                                    />
                                                    {category.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-1">
                                                    <button
                                                        onClick={() => navigate(`/services/${category.id}`)}
                                                        className="btn-secondary !size-9 !min-h-9 !p-0"
                                                        title="View category"
                                                        aria-label={`View ${category.name}`}
                                                    >
                                                        <Eye size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/services/${category.id}/?edit=${category.id}`)}
                                                        className="btn-secondary !size-9 !min-h-9 !p-0"
                                                        title="Open category management"
                                                        aria-label={`Manage ${category.name}`}
                                                    >
                                                        <Edit size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => removeCategory(category)}
                                                        disabled={deleteMutation.isPending}
                                                        className="btn-danger !size-9 !min-h-9 !p-0 text-negative hover:!bg-negative/10"
                                                        title="Delete category"
                                                        aria-label={`Delete ${category.name}`}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="divide-y divide-line lg:hidden">
                            {pageCategories.map((category) => (
                                <article key={category.id} className="p-4 sm:p-5">
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-brand/15 bg-brand/10 text-brand">
                                            <ServiceIcon name={category.icon} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-xs font-semibold text-ink">
                                                    {category.name}
                                                </h3>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${category.is_active ? "bg-positive/10 text-positive" : "bg-white/5 text-ink-muted"}`}
                                                >
                                                    {category.is_active ? "ACTIVE" : "INACTIVE"}
                                                </span>
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-ink-muted">
                                                {category.description || "No description"}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center justify-between gap-2">
                                        <span className="text-[10px] text-ink-muted">
                                            {category.subcategories.length} subcategories{" "}
                                            <span className="px-1 text-line">·</span>{" "}
                                            {category.addons.length} add-ons
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() =>
                                                    navigate(`/services/${category.id}?edit=1`)
                                                }
                                                className="btn-quiet !size-8 !min-h-8 !p-0"
                                                aria-label={`Edit ${category.name}`}
                                            >
                                                <Edit3 size={14} />
                                            </button>
                                            <button
                                                onClick={() => removeCategory(category)}
                                                disabled={deleteMutation.isPending}
                                                className="btn-quiet !size-8 !min-h-8 !p-0 text-negative"
                                                aria-label={`Delete ${category.name}`}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                            <Link
                                                to={`/services/${category.id}`}
                                                className="btn-secondary !min-h-8 !px-2.5 text-[9px] no-underline"
                                            >
                                                Manage <ArrowUpRight size={12} />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-4 sm:px-5">
                    <span className="text-[10px] text-ink-muted">
                        Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–
                        {Math.min(page * pageSize, filtered.length)} of {filtered.length}{" "}
                        categories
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
