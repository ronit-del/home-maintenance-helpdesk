import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardShadow, colors, radius } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { catalogService } from "@/services";

type FilterPill = "all" | "under_500" | "hourly" | "fixed";

export default function CategoryServicesScreen() {
    const router = useRouter();
    const { id, showAll } = useLocalSearchParams<{
        id: string;
        showAll?: string;
    }>();

    const [activeCatId, setActiveCatId] = useState<number>(Number(id));
    const [filter, setFilter] = useState<FilterPill>("all");
    const [sortAsc, setSortAsc] = useState<boolean>(true);

    const { data: categories = [], isLoading } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });

    const selectedCategory = useMemo(
        () => categories.find((c) => c.id === activeCatId) ?? categories[0] ?? null,
        [categories, activeCatId],
    );

    const filteredSubcategories = useMemo(() => {
        if (!selectedCategory) return [];
        let list = [...selectedCategory.subcategories];

        if (filter === "under_500") {
            list = list.filter((s) => parseFloat(s.base_price) <= 500);
        } else if (filter === "hourly") {
            list = list.filter((s) => s.pricing_type === "hourly");
        } else if (filter === "fixed") {
            list = list.filter((s) => s.pricing_type === "fixed");
        }

        list.sort((a, b) => {
            const diff = parseFloat(a.base_price) - parseFloat(b.base_price);
            return sortAsc ? diff : -diff;
        });

        return list;
    }, [selectedCategory, filter, sortAsc]);

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                {/* Top Bar */}
                <View style={styles.topBar}>
                    <Pressable onPress={() => router.back()} style={styles.roundBtn}>
                        <MaterialCommunityIcons
                            name="arrow-left"
                            size={20}
                            color={colors.text}
                        />
                    </Pressable>
                    <Text style={styles.headerTitle}>
                        {selectedCategory?.name ?? "Services"}
                    </Text>
                    <Pressable
                        onPress={() => setSortAsc((prev) => !prev)}
                        style={styles.roundBtn}
                    >
                        <MaterialCommunityIcons
                            name="tune-variant"
                            size={20}
                            color={colors.text}
                        />
                    </Pressable>
                </View>

                {/* Category Switcher when user tapped "All" */}
                {showAll === "1" && categories.length > 1 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ flexGrow: 0, flexShrink: 0 }}
                        contentContainerStyle={styles.filterRow}
                    >
                        {categories.map((cat) => {
                            const active = cat.id === selectedCategory?.id;
                            return (
                                <Pressable
                                    key={cat.id}
                                    onPress={() => setActiveCatId(cat.id)}
                                    style={[
                                        styles.chip,
                                        active && {
                                            backgroundColor: colors.primary,
                                            borderColor: colors.primary,
                                        },
                                    ]}
                                >
                                    <Text
                                        numberOfLines={1}
                                        style={[
                                            styles.chipText,
                                            active && { color: colors.onPrimary },
                                        ]}
                                    >
                                        {cat.name}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                )}

                {/* Filter Chips */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ flexGrow: 0, flexShrink: 0 }}
                    contentContainerStyle={styles.filterRow}
                >
                    {[
                        { key: "all", label: "All" },
                        { key: "under_500", label: "Under ₹500" },
                        { key: "hourly", label: "Hourly" },
                        { key: "fixed", label: "Fixed Price" },
                    ].map((pill) => {
                        const active = filter === pill.key;
                        return (
                            <Pressable
                                key={pill.key}
                                onPress={() => setFilter(pill.key as FilterPill)}
                                style={[
                                    styles.chip,
                                    active && {
                                        backgroundColor: colors.primary,
                                        borderColor: colors.primary,
                                    },
                                ]}
                            >
                                <Text
                                    numberOfLines={1}
                                    style={[
                                        styles.chipText,
                                        active && { color: colors.onPrimary },
                                    ]}
                                >
                                    {pill.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {/* Sub-header & Sort */}
                <View style={styles.subHeader}>
                    <View>
                        <Text style={styles.subHeaderTitle}>Available Services</Text>
                        <Text style={styles.subHeaderCount}>
                            {filteredSubcategories.length} verified services available
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => setSortAsc((s) => !s)}
                        style={styles.sortBtn}
                    >
                        <Text style={styles.sortText}>
                            Sort: {sortAsc ? "Low → High" : "High → Low"}
                        </Text>
                    </Pressable>
                </View>

                {/* Subcategory Cards */}
                <ScrollView
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                >
                    {isLoading ? (
                        <Text style={{ color: colors.muted }}>Loading services...</Text>
                    ) : filteredSubcategories.length === 0 ? (
                        <Text style={{ color: colors.muted }}>
                            No services match this filter.
                        </Text>
                    ) : (
                        filteredSubcategories.map((sub) => (
                            <View key={sub.id} style={styles.card}>
                                <View style={styles.cardTop}>
                                    <View style={styles.cardThumb}>
                                        <MaterialCommunityIcons
                                            name={(selectedCategory?.icon as any) || "wrench"}
                                            size={32}
                                            color={colors.primary}
                                        />
                                    </View>

                                    <View style={{ flex: 1, gap: 4 }}>
                                        <Text style={styles.cardTitle}>{sub.name}</Text>
                                        {sub.description && (
                                            <Text style={styles.cardDesc} numberOfLines={2}>
                                                {sub.description}
                                            </Text>
                                        )}
                                        <View style={styles.priceRatingRow}>
                                            <Text style={styles.cardPrice}>
                                                {formatCurrency(sub.base_price)}/{sub.unit_label}
                                            </Text>
                                            <View style={styles.ratingBadge}>
                                                <MaterialCommunityIcons
                                                    name="star"
                                                    size={13}
                                                    color="#F59E0B"
                                                />
                                                <Text style={styles.ratingText}>4.8</Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.cardActions}>
                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/service/[id]",
                                                params: {
                                                    id: String(sub.id),
                                                    categoryId: String(selectedCategory!.id),
                                                },
                                            })
                                        }
                                        style={styles.secondaryBtn}
                                    >
                                        <MaterialCommunityIcons
                                            name="eye-outline"
                                            size={16}
                                            color={colors.primary}
                                        />
                                        <Text style={styles.secondaryBtnText}>View Details</Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/service/[id]",
                                                params: {
                                                    id: String(sub.id),
                                                    categoryId: String(selectedCategory!.id),
                                                },
                                            })
                                        }
                                        style={styles.primaryBtn}
                                    >
                                        <MaterialCommunityIcons
                                            name="calendar-check"
                                            size={16}
                                            color={colors.onPrimary}
                                        />
                                        <Text style={styles.primaryBtnText}>Book Now</Text>
                                    </Pressable>
                                </View>
                            </View>
                        ))
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    topGradient: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 240,
    },

    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
    },

    roundBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    headerTitle: { fontSize: 18, fontWeight: "700", color: colors.text },

    filterRow: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        gap: 8,
        flexDirection: "row",
        alignItems: "center",
    },

    chip: {
        flexShrink: 0,
        flexGrow: 0,
        flexBasis: "auto",
        height: 36,
        paddingHorizontal: 16,
        borderRadius: 999,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        ...cardShadow,
    },

    chipText: {
        flexShrink: 0,
        fontSize: 13,
        fontWeight: "600",
        color: colors.text,
    },

    subHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 10,
    },

    subHeaderTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
    subHeaderCount: { fontSize: 12, color: colors.muted },
    sortBtn: { paddingVertical: 4, paddingHorizontal: 8 },
    sortText: { fontSize: 13, fontWeight: "600", color: colors.primary },
    listContent: { padding: 20, paddingTop: 4, gap: 14, paddingBottom: 40 },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 14,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    cardTop: { flexDirection: "row", gap: 12 },

    cardThumb: {
        width: 76,
        height: 76,
        borderRadius: 14,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
    cardDesc: { fontSize: 12, color: colors.muted, lineHeight: 17 },

    priceRatingRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 4,
    },

    cardPrice: { fontSize: 15, fontWeight: "700", color: colors.primary },

    ratingBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#FEF3C7",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },

    ratingText: { fontSize: 12, fontWeight: "700", color: "#92400E" },
    cardActions: { flexDirection: "row", gap: 10 },

    secondaryBtn: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: colors.soft,
    },

    secondaryBtnText: { fontSize: 13, fontWeight: "700", color: colors.primary },

    primaryBtn: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: colors.primary,
    },

    primaryBtnText: { fontSize: 13, fontWeight: "700", color: colors.onPrimary },
});
