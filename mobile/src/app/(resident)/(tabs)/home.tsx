import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardShadow, colors, radius } from "@/components/ui";
import { useAuth } from "@/services/auth";
import { formatCurrency } from "@/lib/types";
import { catalogService } from "@/services";

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
}

export default function ResidentHome() {
    const router = useRouter();
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState("");

    const { data: categories = [], isLoading } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });

    const popularServices = useMemo(() => {
        const items = categories.flatMap((cat) =>
            cat.subcategories.map((sub) => ({
                ...sub,
                categoryName: cat.name,
                categoryIcon: cat.icon,
            })),
        );
        if (!searchQuery.trim()) return items.slice(0, 4);
        const q = searchQuery.toLowerCase();
        return items.filter(
            (i) =>
                i.name.toLowerCase().includes(q) ||
                i.categoryName.toLowerCase().includes(q),
        );
    }, [categories, searchQuery]);

    const visibleCategories = categories.slice(0, 3);

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* 1. Header */}
                    <View style={styles.headerRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.greetingLabel}>{getGreeting()},</Text>
                            <Text style={styles.userName}>{user?.name || "Resident"}</Text>
                        </View>

                        <Pressable
                            onPress={() => router.push("/(resident)/(tabs)/requests")}
                            style={styles.iconCircle}
                        >
                            <MaterialCommunityIcons name="bell-outline" size={22} color={colors.text} />
                        </Pressable>

                        <Pressable
                            onPress={() => router.push("/(resident)/(tabs)/profile")}
                            style={[styles.iconCircle, { backgroundColor: colors.primary }]}
                        >
                            <MaterialCommunityIcons name="account" size={22} color={colors.onPrimary} />
                        </Pressable>
                    </View>

                    {/* 2. Search Bar + Filter Button */}
                    <View style={styles.searchRow}>
                        <View style={styles.searchInputWrap}>
                            <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
                            <TextInput
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholder="Search for service..."
                                placeholderTextColor={colors.muted}
                                style={styles.searchInput}
                            />
                        </View>
                        <Pressable
                            onPress={() => {
                                if (categories[0]) {
                                    router.push({
                                        pathname: "/(resident)/category/[id]",
                                        params: { id: String(categories[0].id), showAll: "1" },
                                    });
                                }
                            }}
                            style={styles.filterBtn}
                        >
                            <MaterialCommunityIcons name="tune-variant" size={20} color={colors.text} />
                        </Pressable>
                    </View>

                    {/* 3. Categories Row (3 Categories + "All" button) */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Categories</Text>
                            <Pressable
                                onPress={() => {
                                    if (categories[0]) {
                                        router.push({
                                            pathname: "/(resident)/category/[id]",
                                            params: { id: String(categories[0].id), showAll: "1" },
                                        });
                                    }
                                }}
                            >
                                <Text style={styles.viewAllText}>View All</Text>
                            </Pressable>
                        </View>

                        <View style={styles.categoriesGrid}>
                            {visibleCategories.map((cat, index) => {
                                const isHighlighted = index === 0;
                                return (
                                    <Pressable
                                        key={cat.id}
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/category/[id]",
                                                params: { id: String(cat.id) },
                                            })
                                        }
                                        style={[
                                            styles.categoryCard,
                                            isHighlighted && {
                                                backgroundColor: colors.primary,
                                                borderColor: colors.primary,
                                            },
                                        ]}
                                    >
                                        <View
                                            style={[
                                                styles.categoryIconCircle,
                                                isHighlighted && { backgroundColor: "rgba(255,255,255,0.2)" },
                                            ]}
                                        >
                                            <MaterialCommunityIcons
                                                name={(cat.icon as any) || "wrench"}
                                                size={24}
                                                color={isHighlighted ? colors.onPrimary : colors.primary}
                                            />
                                        </View>
                                        <Text
                                            numberOfLines={1}
                                            style={[
                                                styles.categoryLabel,
                                                isHighlighted && { color: colors.onPrimary },
                                            ]}
                                        >
                                            {cat.name}
                                        </Text>
                                    </Pressable>
                                );
                            })}

                            <Pressable
                                onPress={() => {
                                    if (categories[0]) {
                                        router.push({
                                            pathname: "/(resident)/category/[id]",
                                            params: { id: String(categories[0].id), showAll: "1" },
                                        });
                                    }
                                }}
                                style={styles.categoryCard}
                            >
                                <View style={styles.categoryIconCircle}>
                                    <MaterialCommunityIcons name="view-grid-outline" size={24} color={colors.primary} />
                                </View>
                                <Text style={styles.categoryLabel}>All</Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* 4. Emerald Gradient Promo Banner */}
                    <LinearGradient
                        colors={["#0B6E4F", "#064E3B"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.promoBanner}
                    >
                        <View style={{ flex: 1, gap: 6 }}>
                            <View style={styles.offerBadge}>
                                <Text style={styles.offerBadgeText}>Limited offer</Text>
                            </View>
                            <Text style={styles.promoTitle}>Smart Home{"\n"}Service</Text>
                            <Pressable
                                onPress={() => {
                                    if (categories[0]) {
                                        router.push({
                                            pathname: "/(resident)/category/[id]",
                                            params: { id: String(categories[0].id) },
                                        });
                                    }
                                }}
                                style={styles.promoBtn}
                            >
                                <MaterialCommunityIcons name="calendar-check" size={15} color={colors.primary} />
                                <Text style={styles.promoBtnText}>Book Now</Text>
                            </Pressable>
                        </View>

                        <View style={styles.discountCircle}>
                            <Text style={styles.discountPct}>30%</Text>
                            <Text style={styles.discountOff}>OFF</Text>
                        </View>
                    </LinearGradient>

                    {/* 5. Popular Services */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Popular services</Text>
                            <Pressable
                                onPress={() => {
                                    if (categories[0]) {
                                        router.push({
                                            pathname: "/(resident)/category/[id]",
                                            params: { id: String(categories[0].id), showAll: "1" },
                                        });
                                    }
                                }}
                            >
                                <Text style={styles.viewAllText}>View All</Text>
                            </Pressable>
                        </View>

                        {isLoading ? (
                            <Text style={{ color: colors.muted }}>Loading services...</Text>
                        ) : (
                            popularServices.map((item) => (
                                <View key={item.id} style={styles.popularCard}>
                                    <View style={styles.popularIconBox}>
                                        <MaterialCommunityIcons
                                            name={(item.categoryIcon as any) || "sparkles"}
                                            size={28}
                                            color={colors.primary}
                                        />
                                    </View>

                                    <View style={{ flex: 1, gap: 4 }}>
                                        <Text style={styles.popularTitle} numberOfLines={1}>
                                            {item.name}
                                        </Text>
                                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                                            <MaterialCommunityIcons name="star" size={14} color="#F59E0B" />
                                            <Text style={{ fontSize: 12, color: colors.muted }}>4.8 · Verified</Text>
                                        </View>
                                        <Text style={styles.popularPrice}>
                                            Starting {formatCurrency(item.base_price)}/{item.unit_label}
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/service/[id]",
                                                params: {
                                                    id: String(item.id),
                                                    categoryId: String(item.category_id),
                                                },
                                            })
                                        }
                                        style={styles.bookNowSmallBtn}
                                    >
                                        <MaterialCommunityIcons name="calendar-plus" size={14} color={colors.onPrimary} />
                                        <Text style={styles.bookNowSmallText}>Book Now</Text>
                                    </Pressable>
                                </View>
                            ))
                        )}
                    </View>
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
        height: 260,
    },

    scrollContent: { padding: 20, paddingBottom: 110, gap: 20 },
    headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    greetingLabel: { fontSize: 13, color: colors.softText, fontWeight: "500" },
    userName: { fontSize: 20, fontWeight: "800", color: colors.text },

    iconCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    searchRow: { flexDirection: "row", gap: 10 },

    searchInputWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.card,
        borderRadius: 999,
        paddingHorizontal: 14,
        height: 46,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 8,
        ...cardShadow,
    },

    searchInput: { flex: 1, fontSize: 14, color: colors.text },

    filterBtn: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    section: { gap: 12 },
    sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    viewAllText: { fontSize: 13, fontWeight: "700", color: colors.primary },
    categoriesGrid: { flexDirection: "row", gap: 10 },

    categoryCard: {
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: radius.card,
        paddingVertical: 12,
        paddingHorizontal: 6,
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    categoryIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    categoryLabel: { fontSize: 12, fontWeight: "600", color: colors.text, textAlign: "center" },

    promoBanner: {
        borderRadius: radius.card,
        padding: 18,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        ...cardShadow,
    },
    offerBadge: {
        alignSelf: "flex-start",
        backgroundColor: "rgba(255,255,255,0.18)",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },

    offerBadgeText: { color: colors.onPrimary, fontSize: 11, fontWeight: "600" },
    promoTitle: { color: colors.onPrimary, fontSize: 20, fontWeight: "800", lineHeight: 25 },

    promoBtn: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colors.card,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        marginTop: 4,
    },

    promoBtnText: { color: colors.primary, fontWeight: "700", fontSize: 12 },

    discountCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
    },

    discountPct: { fontSize: 18, fontWeight: "800", color: colors.primary },
    discountOff: { fontSize: 12, fontWeight: "700", color: colors.text },

    popularCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 12,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    popularIconBox: {
        width: 56,
        height: 56,
        borderRadius: 14,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    popularTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
    popularPrice: { fontSize: 13, fontWeight: "700", color: colors.primary },

    bookNowSmallBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
    },

    bookNowSmallText: { color: colors.onPrimary, fontSize: 12, fontWeight: "700" },
});