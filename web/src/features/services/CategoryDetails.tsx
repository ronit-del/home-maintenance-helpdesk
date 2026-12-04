import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ArrowLeft,
    ChevronDown,
    CirclePlus,
    Edit,
    PackagePlus,
    Plus,
    Save,
    Shapes,
    Trash2,
    Wrench,
    X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import {
    Link,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";
import { catalogApi, errorMessage } from "../../api";
import {
    EmptyState,
    LoadingState,
    PageHeader,
    Panel,
} from "../../components/ui";
import type {
    Category,
    PricingType,
    ServiceAddon,
    Subcategory,
} from "../../lib/types";
import { ServiceIcon } from "./ServiceIcon";
import { availableServiceIcons } from "./serviceIconOptions";

type SubcategoryPayload = {
    name: string;
    description: string | null;
    base_price: number;
    pricing_type: PricingType;
    unit_label: string;
    min_quantity: number;
    is_active: boolean;
};

type AddonPayload = {
    name: string;
    description: string | null;
    price: number;
    subcategory_id: number | null;
    is_active: boolean;
};

function confirmDelete(message: string) {
    return window.confirm(message);
}

export function CategoryDetails() {
    const { categoryId } = useParams<{ categoryId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const [showCategoryEdit, setShowCategoryEdit] = useState(
        searchParams.get("edit") === "1",
    );
    const [showSubForm, setShowSubForm] = useState(false);
    const [editingSubcategory, setEditingSubcategory] = useState<number | null>(
        null,
    );
    const [addonFormTarget, setAddonFormTarget] = useState<number | null>(null);
    const [editingAddon, setEditingAddon] = useState<number | null>(null);
    const [errorMessageText, setErrorMessageText] = useState("");


    const pricingLabels: Record<PricingType, string> = {
        fixed: "Fixed price",
        hourly: "Hourly rate",
        per_room: "Per room",
        per_sqft: "Per sq. ft.",
    };

    const {
        data: categories = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: () => catalogApi.getCategories(true),
    });
    const category = categories.find((item) => item.id === Number(categoryId));

    const refreshCatalog = () => {
        setErrorMessageText("");
        queryClient.invalidateQueries({ queryKey: ["catalog"] });
    };
    const showError = (error: unknown) =>
        setErrorMessageText(errorMessage(error));

    const updateCategoryMutation = useMutation({
        mutationFn: (payload: {
            name: string;
            description: string | null;
            icon: string;
            is_active: boolean;
        }) => catalogApi.updateCategory(Number(categoryId), payload),
        onSuccess: () => {
            setShowCategoryEdit(false);
            setSearchParams({});
            refreshCatalog();
        },
        onError: showError,
    });
    const deleteCategoryMutation = useMutation({
        mutationFn: () => catalogApi.deleteCategory(Number(categoryId)),
        onSuccess: () => {
            queryClient.setQueryData<Category[]>(["catalog", "categories"], (items) =>
                items?.filter((item) => item.id !== Number(categoryId)),
            );
            refreshCatalog();
            navigate("/services");
        },
        onError: showError,
    });
    const createSubcategoryMutation = useMutation({
        mutationFn: (payload: SubcategoryPayload) =>
            catalogApi.createSubcategory({
                category_id: Number(categoryId),
                ...payload,
                description: payload.description ?? undefined,
            }),
        onSuccess: () => {
            setShowSubForm(false);
            refreshCatalog();
        },
        onError: showError,
    });
    const updateSubcategoryMutation = useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: Partial<SubcategoryPayload>;
        }) => catalogApi.updateSubcategory(id, payload),
        onSuccess: () => {
            setEditingSubcategory(null);
            refreshCatalog();
        },
        onError: showError,
    });
    const deleteSubcategoryMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteSubcategory(id),
        onSuccess: refreshCatalog,
        onError: showError,
    });
    const createAddonMutation = useMutation({
        mutationFn: (payload: AddonPayload) =>
            catalogApi.createAddon({
                category_id: Number(categoryId),
                ...payload,
                description: payload.description ?? undefined,
            }),
        onSuccess: () => {
            setAddonFormTarget(null);
            refreshCatalog();
        },
        onError: showError,
    });
    const updateAddonMutation = useMutation({
        mutationFn: ({
            id,
            payload,
        }: {
            id: number;
            payload: Partial<AddonPayload>;
        }) => catalogApi.updateAddon(id, payload),
        onSuccess: () => {
            setEditingAddon(null);
            refreshCatalog();
        },
        onError: showError,
    });
    const deleteAddonMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteAddon(id),
        onSuccess: refreshCatalog,
        onError: showError,
    });

    if (isLoading) return <LoadingState label="Loading category and services…" />;
    if (isError)
        return (
            <div
                role="alert"
                className="panel border-negative/30 p-6 text-sm text-negative"
            >
                Couldn’t load category details. Please try again.
            </div>
        );
    if (!category)
        return (
            <div className="space-y-5">
                <Link
                    to="/services"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted no-underline hover:text-brand"
                >
                    <ArrowLeft size={15} /> Service management
                </Link>
                <Panel>
                    <EmptyState
                        title="Category not found"
                        description="It may have been deleted, or the link may be incorrect."
                    />
                </Panel>
            </div>
        );

    const addonsBySubcategory = new Map<number, ServiceAddon[]>();
    for (const addon of category.addons) {
        if (addon.subcategory_id === null) continue;
        const group = addonsBySubcategory.get(addon.subcategory_id) ?? [];
        group.push(addon);
        addonsBySubcategory.set(addon.subcategory_id, group);
    }
    const uncategorizedAddons = category.addons.filter(
        (addon) => addon.subcategory_id === null,
    );

    const handleCategoryUpdate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") ?? "").trim();
        const icon = String(data.get("icon") ?? "").trim();
        const is_active = String(data.get("is_active")) === "true";
        if (name.length >= 2 && icon) {
            updateCategoryMutation.mutate({
                name,
                icon,
                description: String(data.get("description") ?? "").trim() || null,
                is_active,
            });
        }
    };
    const toggleCategoryEditor = () => {
        setShowCategoryEdit((show) => {
            const next = !show;
            setSearchParams(next ? { edit: "1" } : {});
            return next;
        });
    };

    const readSubcategoryPayload = (
        form: HTMLFormElement,
    ): SubcategoryPayload => {
        const data = new FormData(form);
        return {
            name: String(data.get("name") ?? "").trim(),
            description: String(data.get("description") ?? "").trim() || null,
            base_price: Number(data.get("base_price")),
            pricing_type: String(data.get("pricing_type")) as PricingType,
            unit_label: String(data.get("unit_label") ?? "").trim(),
            min_quantity: Math.max(1, Number(data.get("min_quantity")) || 1),
            is_active: String(data.get("is_active")) === "true",
        };
    };
    const handleCreateSubcategory = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const payload = readSubcategoryPayload(event.currentTarget);
        if (payload.name.length >= 2 && Number.isFinite(payload.base_price))
            createSubcategoryMutation.mutate(payload);
    };
    const handleUpdateSubcategory = (
        event: FormEvent<HTMLFormElement>,
        id: number,
    ) => {
        event.preventDefault();
        const payload = readSubcategoryPayload(event.currentTarget);
        if (payload.name.length >= 2 && Number.isFinite(payload.base_price))
            updateSubcategoryMutation.mutate({ id, payload });
    };
    const readAddonPayload = (
        form: HTMLFormElement,
        fallbackSubcategoryId: number | null,
    ): AddonPayload => {
        const data = new FormData(form);
        const selectedSubcategoryId = String(data.get("subcategory_id") ?? "");
        return {
            name: String(data.get("name") ?? "").trim(),
            description: String(data.get("description") ?? "").trim() || null,
            price: Number(data.get("price")),
            subcategory_id: data.has("subcategory_id")
                ? selectedSubcategoryId
                    ? Number(selectedSubcategoryId)
                    : null
                : fallbackSubcategoryId,
            is_active: String(data.get("is_active")) === "true",
        };
    };
    const handleCreateAddon = (
        event: FormEvent<HTMLFormElement>,
        subcategoryId: number | null,
    ) => {
        event.preventDefault();
        const payload = readAddonPayload(event.currentTarget, subcategoryId);
        if (payload.name.length >= 2 && Number.isFinite(payload.price))
            createAddonMutation.mutate(payload);
    };
    const handleUpdateAddon = (
        event: FormEvent<HTMLFormElement>,
        addon: ServiceAddon,
    ) => {
        event.preventDefault();
        const payload = readAddonPayload(event.currentTarget, addon.subcategory_id);
        if (payload.name.length >= 2 && Number.isFinite(payload.price))
            updateAddonMutation.mutate({ id: addon.id, payload });
    };

    const renderAddonForm = (
        subcategoryId: number | null,
        addon?: ServiceAddon,
    ) => (
        <form
            onSubmit={(event) =>
                addon
                    ? handleUpdateAddon(event, addon)
                    : handleCreateAddon(event, subcategoryId)
            }
            className="grid gap-3 rounded-xl border border-brand/15 bg-brand/[.035] p-4 sm:grid-cols-2"
        >
            <label className="field-label">
                Add-on name *
                <input
                    className="field"
                    name="name"
                    required
                    minLength={2}
                    defaultValue={addon?.name ?? ""}
                    placeholder="e.g. Express visit"
                />
            </label>
            <label className="field-label">
                Price (₹) *
                <input
                    className="field"
                    name="price"
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    defaultValue={addon?.price ?? ""}
                    placeholder="0.00"
                />
            </label>
            <label className="field-label">
                Description
                <input
                    className="field"
                    name="description"
                    defaultValue={addon?.description ?? ""}
                    placeholder="What does this add-on include?"
                />
            </label>
            <label className="field-label">
                Status
                <select
                    className="field"
                    name="is_active"
                    defaultValue={String(addon?.is_active ?? true)}
                >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                </select>
            </label>
            {addon && (
                <label className="field-label">
                    Belongs to
                    <select
                        className="field"
                        name="subcategory_id"
                        defaultValue={addon.subcategory_id ?? ""}
                    >
                        <option value="">Category-level add-on</option>
                        {category.subcategories.map((subcategory) => (
                            <option key={subcategory.id} value={subcategory.id}>
                                {subcategory.name}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            <div className="flex items-center justify-end gap-2 sm:col-span-2">
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                        setAddonFormTarget(null);
                        setEditingAddon(null);
                    }}
                >
                    <X size={15} /> Cancel
                </button>
                <button
                    type="submit"
                    className="btn-primary"
                    disabled={
                        createAddonMutation.isPending || updateAddonMutation.isPending
                    }
                >
                    <Save size={15} />{" "}
                    {addon
                        ? updateAddonMutation.isPending
                            ? "Saving…"
                            : "Save add-on"
                        : createAddonMutation.isPending
                            ? "Adding…"
                            : "Add add-on"}
                </button>
            </div>
        </form>
    );

    const renderAddonRow = (
        addon: ServiceAddon,
        subcategoryId: number | null,
    ) => (
        <div className="rounded-xl border border-line bg-canvas">
            {editingAddon === addon.id ? (
                <div className="space-y-3 p-3 sm:p-4">
                    {renderAddonForm(subcategoryId, addon)}
                </div>
            ) : (
                <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-raised text-brand">
                        <PackagePlus size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-xs font-semibold text-ink">{addon.name}</h4>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${addon.is_active ? "bg-positive/10 text-positive" : "bg-white/5 text-ink-muted"}`}
                            >
                                {addon.is_active ? "ACTIVE" : "INACTIVE"}
                            </span>
                        </div>
                        <p className="mt-1 text-[10px] leading-5 text-ink-muted">
                            {addon.description || "No description"}
                        </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <span className="text-xs font-semibold text-ink">
                            ₹{Number(addon.price).toFixed(2)}
                        </span>
                        <button
                            className="btn-secondary !size-8 !min-h-8 !p-0"
                            title="Edit add-on"
                            aria-label={`Edit ${addon.name}`}
                            onClick={() => {
                                setEditingAddon(addon.id);
                                setAddonFormTarget(null);
                            }}
                        >
                            <Edit size={13} />
                        </button>
                        <button
                            className="btn-danger !size-8 !min-h-8 !p-0 text-negative"
                            title="Delete add-on"
                            aria-label={`Delete ${addon.name}`}
                            disabled={deleteAddonMutation.isPending}
                            onClick={() =>
                                confirmDelete(`Delete the "${addon.name}" add-on?`) &&
                                deleteAddonMutation.mutate(addon.id)
                            }
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    const renderSubcategoryForm = (subcategory?: Subcategory) => (
        <form
            onSubmit={(event) =>
                subcategory
                    ? handleUpdateSubcategory(event, subcategory.id)
                    : handleCreateSubcategory(event)
            }
            className="grid gap-3 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2 xl:grid-cols-3"
        >
            <label className="field-label">
                Subcategory name *
                <input
                    className="field"
                    name="name"
                    required
                    minLength={2}
                    defaultValue={subcategory?.name ?? ""}
                    placeholder="e.g. Tap repair"
                />
            </label>
            <label className="field-label">
                Base price (₹) *
                <input
                    className="field"
                    name="base_price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    defaultValue={subcategory?.base_price ?? ""}
                    placeholder="0.00"
                />
            </label>
            <label className="field-label">
                Pricing type
                <select
                    className="field"
                    name="pricing_type"
                    defaultValue={subcategory?.pricing_type ?? "fixed"}
                >
                    <option value="fixed">Fixed price</option>
                    <option value="hourly">Hourly</option>
                    <option value="per_room">Per room</option>
                    <option value="per_sqft">Per sq. ft.</option>
                </select>
            </label>
            <label className="field-label">
                Description
                <input
                    className="field"
                    name="description"
                    defaultValue={subcategory?.description ?? ""}
                    placeholder="Short service description"
                />
            </label>
            <label className="field-label">
                Unit label *
                <input
                    className="field"
                    name="unit_label"
                    required
                    defaultValue={subcategory?.unit_label ?? "service"}
                    placeholder="service"
                />
            </label>
            <label className="field-label">
                Minimum quantity
                <input
                    className="field"
                    name="min_quantity"
                    type="number"
                    min="1"
                    max="100"
                    defaultValue={subcategory?.min_quantity ?? 1}
                />
            </label>
            <label className="field-label">
                Status
                <select
                    className="field"
                    name="is_active"
                    defaultValue={String(subcategory?.is_active ?? true)}
                >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                </select>
            </label>
            <div className="flex items-center justify-end gap-2 sm:col-span-2 xl:col-span-3">
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                        setShowSubForm(false);
                        setEditingSubcategory(null);
                    }}
                >
                    <X size={15} /> Cancel
                </button>
                <button
                    type="submit"
                    className="btn-primary"
                    disabled={
                        createSubcategoryMutation.isPending ||
                        updateSubcategoryMutation.isPending
                    }
                >
                    <Save size={15} />{" "}
                    {subcategory
                        ? updateSubcategoryMutation.isPending
                            ? "Saving…"
                            : "Save subcategory"
                        : createSubcategoryMutation.isPending
                            ? "Adding…"
                            : "Add subcategory"}
                </button>
            </div>
        </form>
    );

    return (
        <div className="space-y-7">
            <PageHeader
                title={category.name}
                description="Manage the services in this category, then add optional extras inside each service."
                actions={
                    <Link to="/services" className="btn-secondary no-underline">
                        <ArrowLeft size={15} /> All categories
                    </Link>
                }
            />

            {errorMessageText && (
                <p
                    role="alert"
                    className="rounded-xl border border-negative/20 bg-negative/[.06] px-4 py-3 text-xs leading-5 text-negative"
                >
                    {errorMessageText}
                </p>
            )}

            <Panel className="overflow-hidden">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-brand/15 bg-brand/10 text-brand">
                        <ServiceIcon name={category.icon} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-semibold tracking-tight text-ink">
                                {category.name}
                            </h2>
                            <span
                                className={`rounded-full px-2.5 py-1 text-[8px] font-bold ${category.is_active ? "bg-positive/10 text-positive" : "bg-white/5 text-ink-muted"}`}
                            >
                                {category.is_active ? "ACTIVE" : "INACTIVE"}
                            </span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-ink-muted">
                            {category.description ||
                                "No category description has been added."}
                        </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <button className="btn-secondary" onClick={toggleCategoryEditor}>
                            {showCategoryEdit ? <X size={15} /> : <Edit size={15} />}
                            {showCategoryEdit ? "Close edit" : "Edit category"}
                        </button>
                        <button
                            className="btn-danger !size-9 !min-h-9 !p-0 text-negative"
                            title="Delete category"
                            aria-label="Delete category"
                            disabled={deleteCategoryMutation.isPending}
                            onClick={() =>
                                confirmDelete(
                                    `Delete "${category.name}" and all ${category.subcategories.length} subcategories and ${category.addons.length} add-ons? This cannot be undone.`,
                                ) && deleteCategoryMutation.mutate()
                            }
                        >
                            <Trash2 size={15} />
                        </button>
                    </div>
                </div>
                {showCategoryEdit && (
                    <form
                        key={`${category.id}-${category.name}-${category.icon}`}
                        onSubmit={handleCategoryUpdate}
                        className="grid gap-4 border-t border-line bg-canvas/60 p-5 sm:grid-cols-2 sm:p-6"
                    >
                        <label className="field-label">
                            Category name *
                            <input
                                className="field"
                                name="name"
                                required
                                minLength={2}
                                defaultValue={category.name}
                            />
                        </label>
                        <label className="field-label">
                            Icon
                            <select
                                className="field capitalize"
                                name="icon"
                                defaultValue={category.icon}
                            >
                                {!availableServiceIcons.includes(category.icon) && (
                                    <option value={category.icon}>{category.icon}</option>
                                )}
                                {availableServiceIcons.map((icon) => (
                                    <option key={icon} value={icon}>
                                        {icon}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="field-label">
                            Status
                            <select
                                className="field"
                                name="is_active"
                                defaultValue={String(category.is_active)}
                            >
                                <option value="true">Active</option>
                                <option value="false">Inactive</option>
                            </select>
                        </label>
                        <label className="field-label sm:col-span-2">
                            Description
                            <textarea
                                className="field min-h-20 resize-y"
                                name="description"
                                rows={3}
                                maxLength={1000}
                                defaultValue={category.description ?? ""}
                            />
                        </label>
                        <div className="flex justify-end sm:col-span-2">
                            <button
                                className="btn-primary"
                                type="submit"
                                disabled={updateCategoryMutation.isPending}
                            >
                                <Save size={15} />
                                {updateCategoryMutation.isPending ? "Saving…" : "Save category"}
                            </button>
                        </div>
                    </form>
                )}
                <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
                    {[
                        ["Subcategories", category.subcategories.length],
                        ["Add-ons", category.addons.length],
                        [
                            "Active services",
                            category.subcategories.filter(
                                (subcategory) => subcategory.is_active,
                            ).length,
                        ],
                        [
                            "Active add-ons",
                            category.addons.filter((addon) => addon.is_active).length,
                        ],
                    ].map(([label, count]) => (
                        <div
                            key={label}
                            className="border-b border-line px-5 py-4 even:border-l sm:border-b-0 sm:even:border-l-0 sm:not-first:border-l sm:px-6"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">
                                {label}
                            </p>
                            <p className="mt-1 text-xl font-semibold text-ink">{count}</p>
                        </div>
                    ))}
                </div>
            </Panel>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <span className="eyebrow">Category hierarchy</span>
                    <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">
                        Subcategories & add-ons
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                        Expand a service to manage its optional add-ons.
                    </p>
                </div>
                <button
                    className="btn-primary self-start sm:self-auto"
                    onClick={() => {
                        setShowSubForm((show) => !show);
                        setEditingSubcategory(null);
                    }}
                >
                    {showSubForm ? <X size={15} /> : <Plus size={15} />}
                    {showSubForm ? "Close form" : "Add subcategory"}
                </button>
            </div>

            {showSubForm && (
                <Panel className="space-y-4 p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                        <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
                            <CirclePlus size={16} />
                        </span>
                        <div>
                            <h3 className="text-xs font-semibold text-ink">
                                New subcategory
                            </h3>
                            <p className="mt-0.5 text-[10px] text-ink-muted">
                                This service belongs to {category.name}.
                            </p>
                        </div>
                    </div>
                    {renderSubcategoryForm()}
                </Panel>
            )}

            {!category.subcategories.length ? (
                <Panel>
                    <EmptyState
                        title="No subcategories yet"
                        description="Add the first service to this category. You can add related extras inside it."
                    />
                </Panel>
            ) : (
                <div className="space-y-3">
                    {category.subcategories.map((subcategory) => {
                        const relatedAddons = addonsBySubcategory.get(subcategory.id) ?? [];
                        const isEditing = editingSubcategory === subcategory.id;
                        const isAddingAddon = addonFormTarget === subcategory.id;
                        return (
                            <details
                                key={subcategory.id}
                                className="group panel overflow-hidden"
                            >
                                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:px-5 sm:py-4 [&::-webkit-details-marker]:hidden">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-canvas text-brand">
                                        <Wrench size={17} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-center gap-2">
                                            <span className="truncate text-xs font-semibold text-ink">
                                                {subcategory.name}
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${subcategory.is_active ? "bg-positive/10 text-positive" : "bg-white/5 text-ink-muted"}`}
                                            >
                                                {subcategory.is_active ? "ACTIVE" : "INACTIVE"}
                                            </span>
                                        </span>
                                        <span className="mt-1 block truncate text-[10px] text-ink-muted">
                                            ₹{Number(subcategory.base_price).toFixed(2)} /{" "}
                                            {subcategory.unit_label}{" "}
                                            <span className="px-1 text-line">·</span>
                                            {pricingLabels[subcategory.pricing_type]}{" "}
                                            <span className="px-1 text-line">·</span>
                                            {relatedAddons.length} add-ons
                                        </span>
                                    </span>
                                    <span
                                        className="hidden items-center gap-1 sm:flex"
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            className="btn-secondary !size-8 !min-h-8 !p-0"
                                            title="Edit subcategory"
                                            aria-label={`Edit ${subcategory.name}`}
                                            onClick={() => {
                                                setEditingSubcategory(
                                                    isEditing ? null : subcategory.id,
                                                );
                                                setShowSubForm(false);
                                            }}
                                        >
                                            <Edit size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-danger !size-8 !min-h-8 !p-0 text-negative"
                                            title="Delete subcategory"
                                            aria-label={`Delete ${subcategory.name}`}
                                            disabled={deleteSubcategoryMutation.isPending}
                                            onClick={() =>
                                                confirmDelete(
                                                    `Delete "${subcategory.name}"? Its add-ons will remain in this category as unassigned add-ons.`,
                                                ) && deleteSubcategoryMutation.mutate(subcategory.id)
                                            }
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </span>
                                    <ChevronDown
                                        size={16}
                                        className="shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                                    />
                                </summary>
                                <div className="accordion-content border-t border-line bg-canvas/35 p-4 sm:p-5">
                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-[10px] leading-5 text-ink-muted">
                                            {subcategory.description ||
                                                "No service description has been added."}
                                        </p>
                                        <div className="flex items-center gap-1 sm:hidden">
                                            <button
                                                type="button"
                                                className="btn-secondary !size-8 !min-h-8 !p-0"
                                                aria-label={`Edit ${subcategory.name}`}
                                                onClick={() => {
                                                    setEditingSubcategory(
                                                        isEditing ? null : subcategory.id,
                                                    );
                                                    setShowSubForm(false);
                                                }}
                                            >
                                                <Edit size={13} />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-danger !size-8 !min-h-8 !p-0 text-negative"
                                                aria-label={`Delete ${subcategory.name}`}
                                                onClick={() =>
                                                    confirmDelete(
                                                        `Delete "${subcategory.name}"? Its add-ons will remain in this category as unassigned add-ons.`,
                                                    ) && deleteSubcategoryMutation.mutate(subcategory.id)
                                                }
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>
                                    {isEditing && (
                                        <div className="mb-4">
                                            {renderSubcategoryForm(subcategory)}
                                        </div>
                                    )}
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                        <h4 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.1em] text-ink-muted">
                                            <PackagePlus size={13} className="text-brand" /> Add-ons{" "}
                                            <span className="rounded-full bg-white/5 px-1.5 py-0.5 text-[8px]">
                                                {relatedAddons.length}
                                            </span>
                                        </h4>
                                        <button
                                            className="btn-secondary"
                                            onClick={() => {
                                                setAddonFormTarget(
                                                    isAddingAddon ? null : subcategory.id,
                                                );
                                                setEditingAddon(null);
                                            }}
                                        >
                                            {isAddingAddon ? <X size={15} /> : <Plus size={15} />}
                                            {isAddingAddon ? "Close form" : "Add add-on"}
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        {relatedAddons.map((addon) => (
                                            <div key={addon.id}>
                                                {renderAddonRow(addon, subcategory.id)}
                                            </div>
                                        ))}
                                        {isAddingAddon && renderAddonForm(subcategory.id)}
                                        {!relatedAddons.length && !isAddingAddon && (
                                            <div className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-[10px] text-ink-muted">
                                                No add-ons for this service yet.{" "}
                                                <button
                                                    className="font-semibold text-brand hover:underline"
                                                    onClick={() => setAddonFormTarget(subcategory.id)}
                                                >
                                                    Add one
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </details>
                        );
                    })}
                </div>
            )}

            {uncategorizedAddons.length > 0 && (
                <Panel className="overflow-hidden">
                    <div className="flex items-start gap-3 border-b border-line p-4 sm:p-5">
                        <span className="grid size-9 place-items-center rounded-xl border border-line bg-canvas text-ink-muted">
                            <Shapes size={16} />
                        </span>
                        <div>
                            <h3 className="text-xs font-semibold text-ink">
                                Category-level add-ons
                            </h3>
                            <p className="mt-1 text-[10px] leading-5 text-ink-muted">
                                These existing extras apply to the category rather than an
                                individual subcategory.
                            </p>
                        </div>
                    </div>
                    <div className="space-y-2 p-4 sm:p-5">
                        {uncategorizedAddons.map((addon) => (
                            <div key={addon.id}>{renderAddonRow(addon, null)}</div>
                        ))}
                        {addonFormTarget === 0 && renderAddonForm(null)}
                        {addonFormTarget !== 0 && (
                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    setAddonFormTarget(0);
                                    setEditingAddon(null);
                                }}
                            >
                                <Plus size={15} /> Add category-level extra
                            </button>
                        )}
                    </div>
                </Panel>
            )}
        </div>
    );
}
