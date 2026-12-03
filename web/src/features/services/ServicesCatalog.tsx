import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Plus, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { catalogApi, errorMessage } from "../../api";
import { formatCurrency, type PricingType } from "../../lib/types";

const pricingLabels: Record<PricingType, string> = {
    fixed: "Fixed Price",
    hourly: "Hourly Rate",
    per_room: "Per Room",
    per_sqft: "Per Sq. Ft.",
};

export function ServicesCatalog() {
    const queryClient = useQueryClient();
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState("");

    // Category Form State
    const [catName, setCatName] = useState("");
    const [catDesc, setCatDesc] = useState("");
    const [catIcon, setCatIcon] = useState("wrench");

    // Subcategory Form State
    const [subName, setSubName] = useState("");
    const [subDesc, setSubDesc] = useState("");
    const [subPrice, setSubPrice] = useState("");
    const [subPricingType, setSubPricingType] = useState<PricingType>("fixed");
    const [subUnitLabel, setSubUnitLabel] = useState("service");
    const [subMinQty, setSubMinQty] = useState("1");

    // Add-on Form State
    const [addonName, setAddonName] = useState("");
    const [addonDesc, setAddonDesc] = useState("");
    const [addonPrice, setAddonPrice] = useState("");
    const [addonSubId, setAddonSubId] = useState<string>("");

    const { data: categories = [], isLoading } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: () => catalogApi.listCategories(true),
    });

    useEffect(() => {
        if (categories.length > 0 && !categories.some((c) => c.id === selectedCategoryId)) {
            setSelectedCategoryId(categories[0].id);
        }
    }, [categories, selectedCategoryId]);

    const activeCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;

    const invalidateCatalog = () => {
        setErrorMsg("");
        queryClient.invalidateQueries({ queryKey: ["catalog"] });
    };

    // --- Mutations ---
    const createCatMutation = useMutation({
        mutationFn: () =>
            catalogApi.createCategory({
                name: catName.trim(),
                description: catDesc.trim() || undefined,
                icon: catIcon.trim() || "wrench",
            }),
        onSuccess: (created) => {
            setCatName("");
            setCatDesc("");
            setCatIcon("wrench");
            setSelectedCategoryId(created.id);
            invalidateCatalog();
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const toggleCatMutation = useMutation({
        mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
            catalogApi.updateCategory(id, { is_active }),
        onSuccess: invalidateCatalog,
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const deleteCatMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteCategory(id),
        onSuccess: invalidateCatalog,
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const createSubMutation = useMutation({
        mutationFn: () =>
            catalogApi.createSubcategory({
                category_id: activeCategory!.id,
                name: subName.trim(),
                description: subDesc.trim() || undefined,
                base_price: Number(subPrice),
                pricing_type: subPricingType,
                unit_label: subUnitLabel.trim() || "service",
                min_quantity: Math.max(1, Number(subMinQty) || 1),
            }),
        onSuccess: () => {
            setSubName("");
            setSubDesc("");
            setSubPrice("");
            setSubPricingType("fixed");
            setSubUnitLabel("service");
            setSubMinQty("1");
            invalidateCatalog();
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const toggleSubMutation = useMutation({
        mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
            catalogApi.updateSubcategory(id, { is_active }),
        onSuccess: invalidateCatalog,
    });

    const deleteSubMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteSubcategory(id),
        onSuccess: invalidateCatalog,
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const createAddonMutation = useMutation({
        mutationFn: () =>
            catalogApi.createAddon({
                category_id: activeCategory!.id,
                subcategory_id: addonSubId ? Number(addonSubId) : null,
                name: addonName.trim(),
                description: addonDesc.trim() || undefined,
                price: Number(addonPrice),
            }),
        onSuccess: () => {
            setAddonName("");
            setAddonDesc("");
            setAddonPrice("");
            setAddonSubId("");
            invalidateCatalog();
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const toggleAddonMutation = useMutation({
        mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
            catalogApi.updateAddon(id, { is_active }),
        onSuccess: invalidateCatalog,
    });

    const deleteAddonMutation = useMutation({
        mutationFn: (id: number) => catalogApi.deleteAddon(id),
        onSuccess: invalidateCatalog,
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const handlePricingTypeChange = (type: PricingType) => {
        setSubPricingType(type);
        const defaultUnits: Record<PricingType, string> = {
            fixed: "service",
            hourly: "hr",
            per_room: "room",
            per_sqft: "sq ft",
        };
        setSubUnitLabel(defaultUnits[type]);
    };

    const handleCreateCategory = (e: FormEvent) => {
        e.preventDefault();
        if (!catName.trim()) return;
        createCatMutation.mutate();
    };

    const handleCreateSub = (e: FormEvent) => {
        e.preventDefault();
        if (!activeCategory || !subName.trim() || subPrice === "") return;
        createSubMutation.mutate();
    };

    const handleCreateAddon = (e: FormEvent) => {
        e.preventDefault();
        if (!activeCategory || !addonName.trim() || addonPrice === "") return;
        createAddonMutation.mutate();
    };

    const inputStyle = {
        padding: "9px 12px",
        borderRadius: "var(--radius-input)",
        border: "1px solid var(--color-border)",
        fontSize: "14px",
        backgroundColor: "var(--color-card)",
        color: "var(--color-text)",
    };

    const primaryBtnStyle = {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "9px 16px",
        borderRadius: "var(--radius-button)",
        border: "none",
        backgroundColor: "var(--color-primary)",
        color: "var(--color-onPrimary)",
        fontWeight: 600,
        fontSize: "13px",
        cursor: "pointer",
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div>
                <h1 style={{ fontSize: "24px", fontWeight: 700 }}>Services & Pricing Catalog</h1>
                <p style={{ color: "var(--color-muted)", fontSize: "14px" }}>
                    Configure service categories, subcategories with base pricing, and optional customer add-ons
                </p>
            </div>

            {errorMsg && (
                <div
                    style={{
                        padding: "12px 16px",
                        borderRadius: "10px",
                        backgroundColor: "#FEE2E2",
                        color: "#7F1D1D",
                        fontSize: "14px",
                    }}
                >
                    {errorMsg}
                </div>
            )}

            {/* Two-Column Layout: Left = Categories, Right = Selected Category Subcategories & Add-ons */}
            <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: "24px", alignItems: "start" }}>
                {/* Left Column: Categories List + Create Category Form */}
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <form
                        onSubmit={handleCreateCategory}
                        style={{
                            backgroundColor: "var(--color-card)",
                            borderRadius: "var(--radius-card)",
                            border: "1px solid var(--color-border)",
                            padding: "18px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                        }}
                    >
                        <div style={{ fontWeight: 700, fontSize: "15px" }}>New Service Category</div>
                        <input
                            type="text"
                            required
                            placeholder="Category name (e.g. Home Cleaning)"
                            value={catName}
                            onChange={(e) => setCatName(e.target.value)}
                            style={inputStyle}
                        />
                        <textarea
                            rows={2}
                            placeholder="Description (e.g. Professional deep cleaning for apartments and villas)"
                            value={catDesc}
                            onChange={(e) => setCatDesc(e.target.value)}
                            style={{ ...inputStyle, resize: "vertical" }}
                        />
                        <input
                            type="text"
                            placeholder="Icon name (e.g. broom, pipe-wrench, flash)"
                            value={catIcon}
                            onChange={(e) => setCatIcon(e.target.value)}
                            style={inputStyle}
                        />
                        <button type="submit" disabled={createCatMutation.isPending} style={primaryBtnStyle}>
                            <Plus size={16} />
                            {createCatMutation.isPending ? "Creating..." : "Add Category"}
                        </button>
                    </form>

                    <div
                        style={{
                            backgroundColor: "var(--color-card)",
                            borderRadius: "var(--radius-card)",
                            border: "1px solid var(--color-border)",
                            padding: "14px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                        }}
                    >
                        <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--color-muted)", padding: "4px 6px" }}>
                            CATEGORIES ({categories.length})
                        </div>

                        {isLoading ? (
                            <div style={{ padding: "12px", fontSize: "14px" }}>Loading categories...</div>
                        ) : categories.length === 0 ? (
                            <div style={{ padding: "12px", fontSize: "13px", color: "var(--color-muted)" }}>
                                No categories yet. Add your first service category above.
                            </div>
                        ) : (
                            categories.map((cat) => {
                                const selected = cat.id === activeCategory?.id;
                                return (
                                    <div
                                        key={cat.id}
                                        onClick={() => setSelectedCategoryId(cat.id)}
                                        style={{
                                            padding: "12px",
                                            borderRadius: "12px",
                                            border: "1.5px solid",
                                            borderColor: selected ? "var(--color-primary)" : "var(--color-border)",
                                            backgroundColor: selected ? "var(--color-soft)" : "var(--color-card)",
                                            cursor: "pointer",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "6px",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <span style={{ fontWeight: 700, fontSize: "15px", color: selected ? "var(--color-softText)" : "var(--color-text)" }}>
                                                {cat.name}
                                            </span>
                                            <span
                                                style={{
                                                    fontSize: "11px",
                                                    fontWeight: 600,
                                                    padding: "2px 8px",
                                                    borderRadius: "999px",
                                                    backgroundColor: cat.is_active ? "#D1FAE5" : "#E5E7EB",
                                                    color: cat.is_active ? "#065F46" : "#374151",
                                                }}
                                            >
                                                {cat.is_active ? "Active" : "Hidden"}
                                            </span>
                                        </div>

                                        {cat.description && (
                                            <div style={{ fontSize: "12px", color: "var(--color-muted)", lineHeight: 1.4 }}>
                                                {cat.description}
                                            </div>
                                        )}

                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                                            <span style={{ fontSize: "12px", color: "var(--color-muted)" }}>
                                                {cat.subcategories.length} services · {cat.addons.length} add-ons
                                            </span>
                                            <div style={{ display: "flex", gap: "8px" }} onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCatMutation.mutate({ id: cat.id, is_active: !cat.is_active })}
                                                    style={{
                                                        fontSize: "11px",
                                                        padding: "3px 8px",
                                                        borderRadius: "6px",
                                                        border: "1px solid var(--color-border)",
                                                        backgroundColor: "var(--color-card)",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    {cat.is_active ? "Hide" : "Show"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (confirm(`Delete "${cat.name}" and all its subcategories?`)) {
                                                            deleteCatMutation.mutate(cat.id);
                                                        }
                                                    }}
                                                    style={{
                                                        padding: "3px 6px",
                                                        borderRadius: "6px",
                                                        border: "1px solid var(--color-border)",
                                                        backgroundColor: "var(--color-card)",
                                                        color: "var(--color-danger)",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Column: Subcategories & Add-ons for Active Category */}
                {activeCategory ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                        {/* Category Header Banner */}
                        <div
                            style={{
                                backgroundColor: "var(--color-card)",
                                borderRadius: "var(--radius-card)",
                                border: "1px solid var(--color-border)",
                                padding: "20px",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <Layers size={20} color="var(--color-primary)" />
                                <h2 style={{ fontSize: "20px", fontWeight: 700 }}>{activeCategory.name}</h2>
                            </div>
                            {activeCategory.description && (
                                <p style={{ color: "var(--color-muted)", fontSize: "14px", marginTop: "6px" }}>
                                    {activeCategory.description}
                                </p>
                            )}
                        </div>

                        {/* Subcategories Card */}
                        <div
                            style={{
                                backgroundColor: "var(--color-card)",
                                borderRadius: "var(--radius-card)",
                                border: "1px solid var(--color-border)",
                                padding: "20px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "16px",
                            }}
                        >
                            <h3 style={{ fontSize: "16px", fontWeight: 700 }}>Subcategories & Base Pricing</h3>

                            <form
                                onSubmit={handleCreateSub}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                                    gap: "10px",
                                    padding: "14px",
                                    borderRadius: "12px",
                                    backgroundColor: "var(--color-background)",
                                }}
                            >
                                <input
                                    type="text"
                                    required
                                    placeholder="Subcategory name (e.g. Deep Sofa Cleaning)"
                                    value={subName}
                                    onChange={(e) => setSubName(e.target.value)}
                                    style={inputStyle}
                                />
                                <input
                                    type="text"
                                    placeholder="Description (e.g. Shampoo + vacuum extraction)"
                                    value={subDesc}
                                    onChange={(e) => setSubDesc(e.target.value)}
                                    style={inputStyle}
                                />
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    step="0.01"
                                    placeholder="Base Price (₹)"
                                    value={subPrice}
                                    onChange={(e) => setSubPrice(e.target.value)}
                                    style={inputStyle}
                                />
                                <select
                                    value={subPricingType}
                                    onChange={(e) => handlePricingTypeChange(e.target.value as PricingType)}
                                    style={inputStyle}
                                >
                                    <option value="fixed">Fixed Price</option>
                                    <option value="hourly">Hourly Rate</option>
                                    <option value="per_room">Per Room</option>
                                    <option value="per_sqft">Per Sq. Ft.</option>
                                </select>
                                <input
                                    type="text"
                                    required
                                    placeholder="Unit label (e.g. hr, room, sofa)"
                                    value={subUnitLabel}
                                    onChange={(e) => setSubUnitLabel(e.target.value)}
                                    style={inputStyle}
                                />
                                <input
                                    type="number"
                                    min="1"
                                    placeholder="Min qty (1)"
                                    value={subMinQty}
                                    onChange={(e) => setSubMinQty(e.target.value)}
                                    style={inputStyle}
                                />
                                <button type="submit" disabled={createSubMutation.isPending} style={primaryBtnStyle}>
                                    <Plus size={16} />
                                    {createSubMutation.isPending ? "Adding..." : "Add Subcategory"}
                                </button>
                            </form>

                            {activeCategory.subcategories.length === 0 ? (
                                <p style={{ color: "var(--color-muted)", fontSize: "13px" }}>
                                    No subcategories added under {activeCategory.name} yet.
                                </p>
                            ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px", textAlign: "left" }}>
                                    <thead>
                                        <tr style={{ borderBottom: "1px solid var(--color-border)", color: "var(--color-muted)" }}>
                                            <th style={{ padding: "8px" }}>Service</th>
                                            <th style={{ padding: "8px" }}>Pricing Model</th>
                                            <th style={{ padding: "8px" }}>Rate</th>
                                            <th style={{ padding: "8px" }}>Status</th>
                                            <th style={{ padding: "8px" }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activeCategory.subcategories.map((sub) => (
                                            <tr key={sub.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                                                <td style={{ padding: "10px 8px" }}>
                                                    <div style={{ fontWeight: 600 }}>{sub.name}</div>
                                                    {sub.description && (
                                                        <div style={{ fontSize: "12px", color: "var(--color-muted)" }}>{sub.description}</div>
                                                    )}
                                                </td>
                                                <td style={{ padding: "10px 8px" }}>
                                                    {pricingLabels[sub.pricing_type]} (min {sub.min_quantity})
                                                </td>
                                                <td style={{ padding: "10px 8px", fontWeight: 700, color: "var(--color-primary)" }}>
                                                    {formatCurrency(sub.base_price)} / {sub.unit_label}
                                                </td>
                                                <td style={{ padding: "10px 8px" }}>
                                                    <span
                                                        style={{
                                                            fontSize: "12px",
                                                            fontWeight: 600,
                                                            color: sub.is_active ? "#065F46" : "var(--color-muted)",
                                                        }}
                                                    >
                                                        {sub.is_active ? "Active" : "Hidden"}
                                                    </span>
                                                </td>
                                                <td style={{ padding: "10px 8px" }}>
                                                    <div style={{ display: "flex", gap: "6px" }}>
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleSubMutation.mutate({ id: sub.id, is_active: !sub.is_active })}
                                                            style={{
                                                                fontSize: "12px",
                                                                padding: "4px 8px",
                                                                borderRadius: "6px",
                                                                border: "1px solid var(--color-border)",
                                                                backgroundColor: "var(--color-card)",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            {sub.is_active ? "Hide" : "Show"}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteSubMutation.mutate(sub.id)}
                                                            style={{
                                                                padding: "4px 7px",
                                                                borderRadius: "6px",
                                                                border: "1px solid var(--color-border)",
                                                                backgroundColor: "var(--color-card)",
                                                                color: "var(--color-danger)",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* Optional Add-ons Card */}
                        <div
                            style={{
                                backgroundColor: "var(--color-card)",
                                borderRadius: "var(--radius-card)",
                                border: "1px solid var(--color-border)",
                                padding: "20px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "16px",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <Sparkles size={18} color="var(--color-primary)" />
                                <h3 style={{ fontSize: "16px", fontWeight: 700 }}>Optional Add-ons</h3>
                            </div>

                            <form
                                onSubmit={handleCreateAddon}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                                    gap: "10px",
                                    padding: "14px",
                                    borderRadius: "12px",
                                    backgroundColor: "var(--color-background)",
                                }}
                            >
                                <input
                                    type="text"
                                    required
                                    placeholder="Add-on name (e.g. Inside Fridge Cleaning)"
                                    value={addonName}
                                    onChange={(e) => setAddonName(e.target.value)}
                                    style={inputStyle}
                                />
                                <input
                                    type="text"
                                    placeholder="Description (optional)"
                                    value={addonDesc}
                                    onChange={(e) => setAddonDesc(e.target.value)}
                                    style={inputStyle}
                                />
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    step="0.01"
                                    placeholder="Extra Price (₹)"
                                    value={addonPrice}
                                    onChange={(e) => setAddonPrice(e.target.value)}
                                    style={inputStyle}
                                />
                                <select value={addonSubId} onChange={(e) => setAddonSubId(e.target.value)} style={inputStyle}>
                                    <option value="">All subcategories in {activeCategory.name}</option>
                                    {activeCategory.subcategories.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            Only: {s.name}
                                        </option>
                                    ))}
                                </select>
                                <button type="submit" disabled={createAddonMutation.isPending} style={primaryBtnStyle}>
                                    <Plus size={16} />
                                    {createAddonMutation.isPending ? "Adding..." : "Add Option"}
                                </button>
                            </form>

                            {activeCategory.addons.length === 0 ? (
                                <p style={{ color: "var(--color-muted)", fontSize: "13px" }}>
                                    No optional add-ons created for {activeCategory.name} yet.
                                </p>
                            ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px", textAlign: "left" }}>
                                    <thead>
                                        <tr style={{ borderBottom: "1px solid var(--color-border)", color: "var(--color-muted)" }}>
                                            <th style={{ padding: "8px" }}>Add-on</th>
                                            <th style={{ padding: "8px" }}>Applies To</th>
                                            <th style={{ padding: "8px" }}>Price</th>
                                            <th style={{ padding: "8px" }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activeCategory.addons.map((addon) => {
                                            const scopedSub = activeCategory.subcategories.find(
                                                (s) => s.id === addon.subcategory_id
                                            );
                                            return (
                                                <tr key={addon.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                                                    <td style={{ padding: "10px 8px" }}>
                                                        <div style={{ fontWeight: 600 }}>{addon.name}</div>
                                                        {addon.description && (
                                                            <div style={{ fontSize: "12px", color: "var(--color-muted)" }}>{addon.description}</div>
                                                        )}
                                                    </td>
                                                    <td style={{ padding: "10px 8px", color: "var(--color-muted)" }}>
                                                        {scopedSub ? scopedSub.name : `All ${activeCategory.name}`}
                                                    </td>
                                                    <td style={{ padding: "10px 8px", fontWeight: 700, color: "var(--color-primary)" }}>
                                                        +{formatCurrency(addon.price)}
                                                    </td>
                                                    <td style={{ padding: "10px 8px" }}>
                                                        <div style={{ display: "flex", gap: "6px" }}>
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleAddonMutation.mutate({ id: addon.id, is_active: !addon.is_active })}
                                                                style={{
                                                                    fontSize: "12px",
                                                                    padding: "4px 8px",
                                                                    borderRadius: "6px",
                                                                    border: "1px solid var(--color-border)",
                                                                    backgroundColor: "var(--color-card)",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                {addon.is_active ? "Hide" : "Show"}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => deleteAddonMutation.mutate(addon.id)}
                                                                style={{
                                                                    padding: "4px 7px",
                                                                    borderRadius: "6px",
                                                                    border: "1px solid var(--color-border)",
                                                                    backgroundColor: "var(--color-card)",
                                                                    color: "var(--color-danger)",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                ) : (
                    <div
                        style={{
                            backgroundColor: "var(--color-card)",
                            borderRadius: "var(--radius-card)",
                            border: "1px solid var(--color-border)",
                            padding: "32px",
                            color: "var(--color-muted)",
                        }}
                    >
                        Create a category on the left to start adding subcategories and pricing.
                    </div>
                )}
            </div>
        </div>
    );
}