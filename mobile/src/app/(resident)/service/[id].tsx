import * as Icons from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { categoryIcon } from "@/components/design";
import { BottomFadeOverlay, Button, cardShadow, colors, EmptyState, ErrorText, Loading, radius, Screen } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { catalogService, errorMessage } from "@/services";

export default function ServiceDetailsScreen() {
    const router = useRouter();
    const { id, categoryId } = useLocalSearchParams<{ id: string; categoryId: string }>();

    const { data: categories = [], isLoading, error } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });

    const category = useMemo(
        () => categories.find((c) => c.id === Number(categoryId)) ?? categories[0] ?? null,
        [categories, categoryId],
    );

    const [selectedSubId, setSelectedSubId] = useState<number>(Number(id));
    const [quantity, setQuantity] = useState<number>(1);
    const [selectedAddonIds, setSelectedAddonIds] = useState<number[]>([]);

    const activeSub = useMemo(
        () =>
            category?.subcategories.find((s) => s.id === selectedSubId) ??
            category?.subcategories[0] ??
            null,
        [category, selectedSubId],
    );

    useEffect(() => {
        if (activeSub) {
            setQuantity(activeSub.min_quantity);
            setSelectedAddonIds((prev) =>
                prev.filter((aid) => {
                    const addon = category?.addons.find((a) => a.id === aid);
                    return addon && (!addon.subcategory_id || addon.subcategory_id === activeSub.id);
                }),
            );
        }
    }, [activeSub?.id]);

    const applicableAddons = useMemo(() => {
        if (!category) return [];
        return category.addons.filter(
            (a) => a.subcategory_id === null || a.subcategory_id === activeSub?.id,
        );
    }, [category, activeSub]);

    const subtotal = useMemo(() => {
        if (!activeSub) return 0;
        const rate = parseFloat(activeSub.base_price) || 0;
        const base = activeSub.pricing_type === "fixed" ? rate : rate * quantity;
        const addonsTotal = applicableAddons
            .filter((a) => selectedAddonIds.includes(a.id))
            .reduce((sum, a) => sum + (parseFloat(a.price) || 0), 0);
        return base + addonsTotal;
    }, [activeSub, quantity, applicableAddons, selectedAddonIds]);

    const toggleAddon = (addonId: number) => {
        setSelectedAddonIds((prev) =>
            prev.includes(addonId) ? prev.filter((x) => x !== addonId) : [...prev, addonId],
        );
    };

    if (isLoading) return <Loading label="Loading service details" />;
    if (error) {
        return (
            <Screen>
                <ErrorText>{errorMessage(error)}</ErrorText>
                <Button label="Go back" variant="secondary" onPress={() => router.back()} />
            </Screen>
        );
    }
    if (!category || !activeSub) {
        return (
            <Screen>
                <EmptyState
                    icon="toolbox-outline"
                    title="Service not found"
                    message="This service may no longer be available."
                    action={<Button label="Go back" variant="secondary" onPress={() => router.back()} />}
                />
            </Screen>
        );
    }

    return (
        <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Hero Header */}
                <LinearGradient
                    colors={["#A7F3D0", "#ECFDF5", "#FFFFFF"]}
                    locations={[0, 0.65, 1]}
                    style={styles.heroBox}
                >
                    <View style={styles.heroTopRow}>
                        <Pressable onPress={() => router.back()} style={styles.heroBackBtn}>
                            <Icons.MaterialCommunityIcons name="arrow-left" size={20} color={colors.text} />
                        </Pressable>
                        <Text style={styles.heroHeaderLabel}>Details</Text>
                        <View style={{ width: 38 }} />
                    </View>

                    <View style={styles.heroIconWrap}>
                        <Icons.MaterialCommunityIcons
                            name={categoryIcon(category)}
                            size={64}
                            color={colors.primary}
                        />
                    </View>
                    <BottomFadeOverlay height={56} />
                </LinearGradient>

                {/* Category & Subcategory Description */}
                <View style={styles.bodyPad}>
                    <View style={styles.titleRatingRow}>
                        <Text style={styles.title}>{activeSub.name}</Text>
                        <View style={styles.ratingRow}>
                            <Icons.MaterialCommunityIcons name="shape-outline" size={14} color={colors.primary} />
                            <Text style={styles.categoryPill} numberOfLines={1}>{category.name}</Text>
                        </View>
                    </View>

                    <Text style={styles.description}>
                        {activeSub.description || category.description}
                    </Text>

                    {/* Switch Subcategory Option */}
                    {category.subcategories.length > 1 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Service Options</Text>
                            {category.subcategories.map((sub) => {
                                const selected = sub.id === activeSub.id;
                                return (
                                    <Pressable
                                        key={sub.id}
                                        onPress={() => setSelectedSubId(sub.id)}
                                        style={[
                                            styles.optionCard,
                                            selected && {
                                                borderColor: colors.primary,
                                                backgroundColor: colors.soft,
                                            },
                                        ]}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.optionName}>{sub.name}</Text>
                                            <Text style={styles.optionSub}>
                                                {sub.pricing_type === "fixed"
                                                    ? "Fixed Package"
                                                    : `Min ${sub.min_quantity} ${sub.unit_label}(s)`}
                                            </Text>
                                        </View>
                                        <Text style={styles.optionPrice}>
                                            {formatCurrency(sub.base_price)}/{sub.unit_label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    )}

                    {/* Quantity Stepper */}
                    {activeSub.pricing_type !== "fixed" && (
                        <View style={styles.stepperBox}>
                            <View>
                                <Text style={styles.stepperTitle}>
                                    Select {activeSub.unit_label}s
                                </Text>
                                <Text style={styles.stepperSub}>
                                    {formatCurrency(activeSub.base_price)} per {activeSub.unit_label}
                                </Text>
                            </View>

                            <View style={styles.stepperControls}>
                                <Pressable
                                    onPress={() =>
                                        setQuantity((q) => Math.max(activeSub.min_quantity, q - 1))
                                    }
                                    style={styles.stepBtnOutline}
                                >
                                    <Text style={styles.stepBtnOutlineText}>-</Text>
                                </Pressable>
                                <Text style={styles.stepCount}>{quantity}</Text>
                                <Pressable
                                    onPress={() => setQuantity((q) => q + 1)}
                                    style={styles.stepBtnFill}
                                >
                                    <Text style={styles.stepBtnFillText}>+</Text>
                                </Pressable>
                            </View>
                        </View>
                    )}

                    {/* Add Service (Optional Add-ons) */}
                    {applicableAddons.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Add Service (Optional Add-ons)</Text>
                            <View style={styles.addonsGrid}>
                                {applicableAddons.map((addon) => {
                                    const checked = selectedAddonIds.includes(addon.id);
                                    return (
                                        <Pressable
                                            key={addon.id}
                                            onPress={() => toggleAddon(addon.id)}
                                            style={[
                                                styles.addonCard,
                                                checked && {
                                                    borderColor: colors.primary,
                                                    backgroundColor: colors.soft,
                                                },
                                            ]}
                                        >
                                            <View style={styles.addonTop}>
                                                <View style={styles.addonIconCircle}>
                                                    <Icons.MaterialCommunityIcons
                                                        name="plus-box-outline"
                                                        size={22}
                                                        color={colors.primary}
                                                    />
                                                </View>
                                                <View
                                                    style={[
                                                        styles.addPlusCircle,
                                                        checked && { backgroundColor: colors.primary },
                                                    ]}
                                                >
                                                    <Icons.MaterialCommunityIcons
                                                        name={checked ? "check" : "plus"}
                                                        size={16}
                                                        color={checked ? colors.onPrimary : colors.primary}
                                                    />
                                                </View>
                                            </View>

                                            <Text style={styles.addonName} numberOfLines={2}>
                                                {addon.name}
                                            </Text>
                                            <Text style={styles.addonPrice}>
                                                +{formatCurrency(addon.price)}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Sticky Bottom Bar */}
            <View style={styles.bottomBar}>
                <View>
                    <Text style={styles.bottomPriceLabel}>
                        Price ({activeSub.pricing_type === "fixed" ? "Fixed" : `${quantity} ${activeSub.unit_label}`})
                    </Text>
                    <Text style={styles.bottomPriceValue}>{formatCurrency(subtotal)}</Text>
                </View>

                <Pressable
                    onPress={() =>
                        router.push({
                            pathname: "/(resident)/checkout",
                            params: {
                                categoryId: String(category.id),
                                subcategoryId: String(activeSub.id),
                                quantity: String(quantity),
                                addonIds: selectedAddonIds.join(","),
                                subtotal: String(subtotal),
                            },
                        })
                    }
                    style={styles.bookNowBtn}
                >
                    <Text style={styles.bookNowText}>Book Now</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: 100 },

    heroBox: {
        paddingTop: 12,
        paddingBottom: 32,
        paddingHorizontal: 20,
        position: "relative",
    },

    heroTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    heroBackBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        ...cardShadow,
    },

    heroHeaderLabel: { fontSize: 16, fontWeight: "700", color: colors.text },

    heroIconWrap: {
        alignSelf: "center",
        marginTop: 18,
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        ...cardShadow,
    },

    bodyPad: { padding: 20, gap: 16 },

    titleRatingRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 10,
    },

    title: { flex: 1, fontSize: 21, fontWeight: "800", color: colors.text },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
    categoryPill: { fontSize: 12, fontWeight: "700", color: colors.primary },
    description: { fontSize: 14, color: colors.muted, lineHeight: 20 },
    section: { gap: 10, marginTop: 4 },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },

    optionCard: {
        flexDirection: "row",
        alignItems: "center",
        padding: 14,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1.5,
        borderColor: colors.border,
        ...cardShadow,
    },

    optionName: { fontSize: 14, fontWeight: "700", color: colors.text },
    optionSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
    optionPrice: { fontSize: 14, fontWeight: "700", color: colors.primary },

    stepperBox: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        padding: 14,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    stepperTitle: { fontSize: 14, fontWeight: "700", color: colors.text, textTransform: "capitalize" },
    stepperSub: { fontSize: 12, color: colors.muted },
    stepperControls: { flexDirection: "row", alignItems: "center", gap: 14 },

    stepBtnOutline: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1.5,
        borderColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },

    stepBtnOutlineText: { fontSize: 18, fontWeight: "700", color: colors.primary },
    stepCount: { fontSize: 16, fontWeight: "700", color: colors.text },

    stepBtnFill: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },

    stepBtnFillText: { fontSize: 18, fontWeight: "700", color: colors.onPrimary },
    addonsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

    addonCard: {
        width: "48%",
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 12,
        gap: 8,
        borderWidth: 1.5,
        borderColor: colors.border,
        ...cardShadow,
    },

    addonTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },

    addonIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    addPlusCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    addonName: { fontSize: 13, fontWeight: "700", color: colors.text },
    addonPrice: { fontSize: 13, fontWeight: "700", color: colors.primary },

    bottomBar: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    bottomPriceLabel: { fontSize: 12, color: colors.muted },
    bottomPriceValue: { fontSize: 20, fontWeight: "800", color: colors.text },

    bookNowBtn: {
        backgroundColor: colors.primary,
        paddingHorizontal: 36,
        paddingVertical: 14,
        borderRadius: 999,
        ...cardShadow,
    },

    bookNowText: { color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
});