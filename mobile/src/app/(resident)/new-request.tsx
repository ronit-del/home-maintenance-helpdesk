import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
    Body,
    Button,
    ErrorText,
    Field,
    Screen,
    colors,
    radius,
} from "@/components/ui";
import { useAuth } from "@/services/auth";
import { formatAddress, formatCurrency } from "@/lib/types";
import {
    addressService,
    catalogService,
    errorMessage,
    requestService,
} from "@/services";

export default function NewRequest() {
    const router = useRouter();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const params = useLocalSearchParams<{ categoryId?: string }>();

    const {
        data: categories = [],
        isLoading: loadingCatalog,
        error: catalogError,
    } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });

    const { data: savedAddresses = [], error: addressError } = useQuery({
        queryKey: ["addresses"],
        queryFn: addressService.listMine,
    });

    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
        params.categoryId ? Number(params.categoryId) : null,
    );

    const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<
        number | null
    >(null);
    const [quantity, setQuantity] = useState<number>(1);
    const [selectedAddonIds, setSelectedAddonIds] = useState<number[]>([]);

    const [selectedAddressId, setSelectedAddressId] = useState<number | "new">(
        "new",
    );
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [contactPhone, setContactPhone] = useState(user?.phone ?? "");

    // New address fields
    const [label, setLabel] = useState("Home");
    const [flatNumber, setFlatNumber] = useState("");
    const [buildingNumber, setBuildingNumber] = useState("");
    const [areaLocality, setAreaLocality] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("");
    const [stateName, setStateName] = useState("");
    const [country, setCountry] = useState("India");
    const [postalCode, setPostalCode] = useState("");

    // Default to first category if none passed in route params
    useEffect(() => {
        if (categories.length > 0 && !selectedCategoryId) {
            setSelectedCategoryId(categories[0].id);
        }
    }, [categories, selectedCategoryId]);

    const activeCategory = useMemo(
        () => categories.find((c) => c.id === selectedCategoryId) ?? null,
        [categories, selectedCategoryId],
    );

    const activeSubcategory = useMemo(
        () =>
            activeCategory?.subcategories.find(
                (s) => s.id === selectedSubcategoryId,
            ) ?? null,
        [activeCategory, selectedSubcategoryId],
    );

    // Select first subcategory when category changes
    useEffect(() => {
        if (!activeCategory) return;
        const firstSub = activeCategory.subcategories[0] ?? null;
        setSelectedSubcategoryId(firstSub ? firstSub.id : null);
        setQuantity(firstSub ? firstSub.min_quantity : 1);
        setSelectedAddonIds([]);
    }, [activeCategory?.id]);

    // Enforce min_quantity when subcategory changes
    useEffect(() => {
        if (activeSubcategory) {
            setQuantity(activeSubcategory.min_quantity);
            // Remove add-ons scoped to a different subcategory
            setSelectedAddonIds((prev) =>
                prev.filter((addonId) => {
                    const addon = activeCategory?.addons.find((a) => a.id === addonId);
                    return (
                        addon &&
                        (!addon.subcategory_id ||
                            addon.subcategory_id === activeSubcategory.id)
                    );
                }),
            );
        }
    }, [activeSubcategory?.id]);

    // Default to user's saved address if available
    useEffect(() => {
        if (savedAddresses.length > 0 && selectedAddressId === "new") {
            setSelectedAddressId(user?.address_id ?? savedAddresses[0].id);
        }
    }, [savedAddresses, user?.address_id]);

    // Filter add-ons applicable to the selected subcategory
    const availableAddons = useMemo(() => {
        if (!activeCategory) return [];
        return activeCategory.addons.filter(
            (a) =>
                a.subcategory_id === null || a.subcategory_id === selectedSubcategoryId,
        );
    }, [activeCategory, selectedSubcategoryId]);

    // Calculate live estimated total
    const estimatedTotal = useMemo(() => {
        let base = 0;
        if (activeSubcategory) {
            const unitPrice = parseFloat(activeSubcategory.base_price) || 0;
            base =
                activeSubcategory.pricing_type === "fixed"
                    ? unitPrice
                    : unitPrice * quantity;
        }

        const addonsSum = availableAddons
            .filter((a) => selectedAddonIds.includes(a.id))
            .reduce((sum, a) => sum + (parseFloat(a.price) || 0), 0);

        return base + addonsSum;
    }, [activeSubcategory, quantity, availableAddons, selectedAddonIds]);

    const toggleAddon = (id: number) => {
        setSelectedAddonIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const create = useMutation({
        mutationFn: () => {
            const base = {
                title:
                    title.trim() ||
                    `${activeCategory?.name}${activeSubcategory ? ` - ${activeSubcategory.name}` : ""}`,
                description: description.trim(),
                category_id: activeCategory!.id,
                subcategory_id: activeSubcategory?.id ?? null,
                quantity,
                addon_ids: selectedAddonIds,
                contact_phone: contactPhone.trim() || undefined,
            };

            if (selectedAddressId !== "new") {
                return requestService.create({
                    ...base,
                    address_id: selectedAddressId,
                });
            }

            return requestService.create({
                ...base,
                address: {
                    label: label.trim() || undefined,
                    flat_number: flatNumber.trim() || undefined,
                    building_number: buildingNumber.trim() || undefined,
                    area_locality: areaLocality.trim(),
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: stateName.trim(),
                    country: country.trim() || "India",
                    postal_code: postalCode.trim(),
                },
            });
        },

        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["requests"] });
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });
            router.back();
        },
    });

    const newAddressValid =
        areaLocality.trim().length >= 2 &&
        city.trim().length >= 2 &&
        stateName.trim().length >= 2 &&
        country.trim().length >= 2 &&
        postalCode.trim().length >= 4;

    const valid =
        activeCategory !== null &&
        description.trim().length >= 10 &&
        (selectedAddressId !== "new" || newAddressValid);

    if (loadingCatalog) {
        return (
            <Screen>
                <Body muted>Loading services...</Body>
            </Screen>
        );
    }

    return (
        <Screen>
            {catalogError && <ErrorText>{errorMessage(catalogError)}</ErrorText>}
            {addressError && <ErrorText>{errorMessage(addressError)}</ErrorText>}
            {/* 1. Category Selector */}
            <Body>Select Category</Body>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {categories.map((c) => {
                    const selected = c.id === activeCategory?.id;
                    return (
                        <Pressable
                            key={c.id}
                            onPress={() => setSelectedCategoryId(c.id)}
                            style={{
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderRadius: 999,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                backgroundColor: selected ? colors.primary : colors.card,
                            }}
                        >
                            <Text
                                style={{
                                    color: selected ? colors.onPrimary : colors.primary,
                                    fontWeight: "600",
                                }}
                            >
                                {c.name}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {activeCategory?.description && (
                <Body muted /* style={{ fontSize: 13 }} */>
                    {activeCategory.description}
                </Body>
            )}

            {/* 2. Subcategory Selector */}
            {activeCategory && activeCategory.subcategories.length > 0 && (
                <View style={{ gap: 10 }}>
                    <Body>Select Service</Body>
                    {activeCategory.subcategories.map((sub) => {
                        const selected = sub.id === activeSubcategory?.id;
                        return (
                            <Pressable
                                key={sub.id}
                                onPress={() => setSelectedSubcategoryId(sub.id)}
                                style={{
                                    padding: 14,
                                    borderRadius: radius.card,
                                    borderWidth: 1.5,
                                    borderColor: selected ? colors.primary : colors.border,
                                    backgroundColor: selected ? colors.soft : colors.card,
                                    gap: 4,
                                }}
                            >
                                <View
                                    style={{
                                        flexDirection: "row",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                    }}
                                >
                                    <Text
                                        style={{
                                            fontWeight: "700",
                                            fontSize: 15,
                                            color: colors.text,
                                            flex: 1,
                                        }}
                                    >
                                        {sub.name}
                                    </Text>
                                    <Text
                                        style={{
                                            fontWeight: "700",
                                            fontSize: 15,
                                            color: colors.primary,
                                        }}
                                    >
                                        {formatCurrency(sub.base_price)} / {sub.unit_label}
                                    </Text>
                                </View>
                                {sub.description && (
                                    <Text style={{ fontSize: 13, color: colors.muted }}>
                                        {sub.description}
                                    </Text>
                                )}
                            </Pressable>
                        );
                    })}
                </View>
            )}

            {/* 3. Quantity / Hours / Rooms Stepper (for non-fixed pricing) */}
            {activeSubcategory && activeSubcategory.pricing_type !== "fixed" && (
                <View
                    style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: 14,
                        borderRadius: radius.card,
                        backgroundColor: colors.card,
                        borderWidth: 1,
                        borderColor: colors.border,
                    }}
                >
                    <View>
                        <Text style={{ fontWeight: "700", color: colors.text }}>
                            Number of {activeSubcategory.unit_label}s
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.muted }}>
                            Minimum {activeSubcategory.min_quantity}{" "}
                            {activeSubcategory.unit_label}(s)
                        </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                        <Pressable
                            onPress={() =>
                                setQuantity((q) =>
                                    Math.max(activeSubcategory.min_quantity, q - 1),
                                )
                            }
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 18,
                                    fontWeight: "700",
                                    color: colors.primary,
                                }}
                            >
                                -
                            </Text>
                        </Pressable>
                        <Text
                            style={{ fontSize: 16, fontWeight: "700", color: colors.text }}
                        >
                            {quantity}
                        </Text>
                        <Pressable
                            onPress={() => setQuantity((q) => q + 1)}
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                                backgroundColor: colors.primary,
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 18,
                                    fontWeight: "700",
                                    color: colors.onPrimary,
                                }}
                            >
                                +
                            </Text>
                        </Pressable>
                    </View>
                </View>
            )}

            {/* 4. Optional Add-ons */}
            {availableAddons.length > 0 && (
                <View style={{ gap: 10 }}>
                    <Body>Optional Add-ons</Body>
                    {availableAddons.map((addon) => {
                        const checked = selectedAddonIds.includes(addon.id);
                        return (
                            <Pressable
                                key={addon.id}
                                onPress={() => toggleAddon(addon.id)}
                                style={{
                                    padding: 12,
                                    borderRadius: radius.card,
                                    borderWidth: 1.5,
                                    borderColor: checked ? colors.primary : colors.border,
                                    backgroundColor: checked ? colors.soft : colors.card,
                                    flexDirection: "row",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 10,
                                }}
                            >
                                <View style={{ flex: 1, gap: 2 }}>
                                    <Text style={{ fontWeight: "600", color: colors.text }}>
                                        {addon.name}
                                    </Text>
                                    {addon.description && (
                                        <Text style={{ fontSize: 12, color: colors.muted }}>
                                            {addon.description}
                                        </Text>
                                    )}
                                </View>
                                <Text style={{ fontWeight: "700", color: colors.primary }}>
                                    +{formatCurrency(addon.price)}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            )}

            {/* 5. Issue Notes & Contact */}
            <Field
                label="Request Title (Optional)"
                placeholder={
                    activeSubcategory
                        ? activeSubcategory.name
                        : "e.g. 2 BHK Deep Cleaning"
                }
                value={title}
                onChangeText={setTitle}
            />
            <Field
                label="Additional Instructions (min 10 chars) *"
                placeholder="Mention specific stains, access instructions, or preferred time..."
                value={description}
                onChangeText={setDescription}
                multiline
            />
            <Field
                label="Contact Phone"
                placeholder="e.g. +91 98765 43210"
                keyboardType="phone-pad"
                value={contactPhone}
                onChangeText={setContactPhone}
            />

            {/* 6. Service Address */}
            <Body>Service Address</Body>
            {savedAddresses.map((addr) => {
                const active = selectedAddressId === addr.id;
                return (
                    <Pressable
                        key={addr.id}
                        onPress={() => setSelectedAddressId(addr.id)}
                        style={{
                            padding: 14,
                            borderRadius: radius.card,
                            borderWidth: 1.5,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active ? colors.soft : colors.card,
                            gap: 4,
                        }}
                    >
                        <Text style={{ fontWeight: "700", color: colors.text }}>
                            {addr.label || "Saved Address"}
                        </Text>
                        <Text style={{ color: colors.muted, fontSize: 13 }}>
                            {formatAddress(addr)}
                        </Text>
                    </Pressable>
                );
            })}

            <Pressable
                onPress={() => setSelectedAddressId("new")}
                style={{
                    padding: 12,
                    borderRadius: radius.button,
                    borderWidth: 1,
                    borderColor:
                        selectedAddressId === "new" ? colors.primary : colors.border,
                    backgroundColor:
                        selectedAddressId === "new" ? colors.soft : colors.card,
                    alignItems: "center",
                }}
            >
                <Text style={{ fontWeight: "600", color: colors.primary }}>
                    + Use a new address
                </Text>
            </Pressable>

            {selectedAddressId === "new" && (
                <>
                    <Field
                        label="Address Label"
                        placeholder="e.g. Home, Office"
                        value={label}
                        onChangeText={setLabel}
                    />
                    <Field
                        label="Flat / House Number"
                        placeholder="e.g. B-402"
                        value={flatNumber}
                        onChangeText={setFlatNumber}
                    />
                    <Field
                        label="Building Number / Society"
                        placeholder="e.g. Shivalik Heights"
                        value={buildingNumber}
                        onChangeText={setBuildingNumber}
                    />
                    <Field
                        label="Area / Locality *"
                        placeholder="e.g. Paldi"
                        value={areaLocality}
                        onChangeText={setAreaLocality}
                    />
                    <Field
                        label="Landmark (Optional)"
                        placeholder="e.g. Near Paldi Cross Roads"
                        value={landmark}
                        onChangeText={setLandmark}
                    />
                    <Field
                        label="City *"
                        placeholder="e.g. Ahmedabad"
                        value={city}
                        onChangeText={setCity}
                    />
                    <Field
                        label="State *"
                        placeholder="e.g. Gujarat"
                        value={stateName}
                        onChangeText={setStateName}
                    />
                    <Field
                        label="Country *"
                        placeholder="India"
                        value={country}
                        onChangeText={setCountry}
                    />
                    <Field
                        label="Postal / Zip Code *"
                        placeholder="e.g. 380007"
                        keyboardType="number-pad"
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />
                </>
            )}

            {/* 7. Live Price Summary & Submit */}
            <View
                style={{
                    padding: 16,
                    borderRadius: radius.card,
                    backgroundColor: colors.soft,
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <Text
                    style={{ fontWeight: "700", fontSize: 15, color: colors.softText }}
                >
                    Estimated Total
                </Text>
                <Text
                    style={{ fontWeight: "800", fontSize: 20, color: colors.primary }}
                >
                    {formatCurrency(estimatedTotal)}
                </Text>
            </View>

            {create.error && <ErrorText>{errorMessage(create.error)}</ErrorText>}
            <Button
                label={`Confirm Booking · ${formatCurrency(estimatedTotal)}`}
                onPress={() => create.mutate()}
                loading={create.isPending}
                disabled={!valid}
            />
        </Screen>
    );
}
