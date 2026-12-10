import * as Icons from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Avatar, categoryIcon, IconBadge, SectionHeader } from "@/components/design";
import { EmptyState, ErrorText, Skeleton, cardShadow, colors, spacing } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { catalogService, errorMessage, requestService } from "@/services";
import { useAuth } from "@/services/auth";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AIChatbotModal } from "@/components/AIChatbotModal";

const HEADER_ENTRY = FadeInDown.duration(380);
const SEARCH_ENTRY = FadeInDown.delay(50).duration(400);
const HERO_ENTRY = FadeInDown.delay(90).duration(420);
const METRIC_ENTRIES = [
    FadeInDown.delay(140).duration(420),
    FadeInDown.delay(190).duration(420),
];
const CATEGORY_ENTRIES = [
    FadeInDown.delay(230).duration(360),
    FadeInDown.delay(275).duration(360),
    FadeInDown.delay(320).duration(360),
];
const SERVICE_ENTRIES = [
    FadeInDown.delay(280).duration(360),
    FadeInDown.delay(325).duration(360),
    FadeInDown.delay(370).duration(360),
    FadeInDown.delay(415).duration(360),
];
const ACTIVITY_ENTRIES = [
    FadeInDown.delay(330).duration(360),
    FadeInDown.delay(385).duration(360),
];

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
}

function openCategory(router: ReturnType<typeof useRouter>, categoryId: number, showAll = false) {
    router.push({
        pathname: "/(resident)/category/[id]",
        params: { id: String(categoryId), ...(showAll ? { showAll: "1" } : {}) },
    });
}

export default function ResidentHome() {
    const router = useRouter();
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState("");
    const [aiChatOpen, setAiChatOpen] = useState(false);

    const {
        data: categories = [],
        isLoading: categoriesLoading,
        error: categoriesError,
        refetch: refetchCategories,
        isRefetching: categoriesRefetching,
    } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });
    const {
        data: requests = [],
        isLoading: requestsLoading,
        error: requestsError,
        refetch: refetchRequests,
        isRefetching: requestsRefetching,
    } = useQuery({
        queryKey: ["requests"],
        queryFn: requestService.list,
    });

    const popularServices = useMemo(() => {
        const items = categories.flatMap((category) =>
            category.subcategories.map((subcategory) => ({ subcategory, category })),
        );
        if (!searchQuery.trim()) return items.slice(0, 4);
        const query = searchQuery.trim().toLowerCase();
        return items.filter(
            ({ subcategory, category }) =>
                subcategory.name.toLowerCase().includes(query) ||
                category.name.toLowerCase().includes(query),
        );
    }, [categories, searchQuery]);

    const activeCount = requests.filter((request) =>
        ["open", "assigned", "in_progress"].includes(request.status),
    ).length;
    const completedCount = requests.filter((request) =>
        ["resolved", "closed"].includes(request.status),
    ).length;
    const cancelledCount = requests.filter((request) => request.status === "cancelled").length;
    const recentRequests = requests.slice(0, 2);
    const requestTotal = requests.length;

    return (
        <View style={styles.screen}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.46, 1]}
                style={styles.topGradient}
            />
            <SafeAreaView edges={["top"]} style={styles.safeArea}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={
                        <RefreshControl
                            refreshing={categoriesRefetching || requestsRefetching}
                            onRefresh={() => {
                                void Promise.all([refetchCategories(), refetchRequests()]);
                            }}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Animated.View entering={HEADER_ENTRY} style={styles.headerRow}>
                        <View style={styles.headerCopy}>
                            <Text style={styles.greetingLabel}>{getGreeting()}</Text>
                            <Text style={styles.userName} numberOfLines={1}>
                                {user?.name?.split(" ")[0] || "there"}
                            </Text>
                            <Text style={styles.headerHint}>Your home, taken care of.</Text>
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Open notifications"
                            onPress={() => router.push("/(resident)/(tabs)/requests")}
                            style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
                        >
                            <Icons.MaterialCommunityIcons name="bell-outline" size={21} color={colors.text} />
                            {activeCount > 0 && <View style={styles.notificationDot} />}
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Open profile"
                            onPress={() => router.push("/(resident)/(tabs)/profile")}
                        >
                            <Avatar name={user?.name ?? ""} size={44} />
                        </Pressable>
                    </Animated.View>

                    <Animated.View entering={SEARCH_ENTRY} style={styles.searchRow}>
                        <View style={styles.searchInputWrap}>
                            <Icons.MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
                            <TextInput
                                accessibilityLabel="Search home services"
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholder="What can we help with?"
                                placeholderTextColor={colors.muted}
                                returnKeyType="search"
                                style={styles.searchInput}
                            />
                            {searchQuery.length > 0 && (
                                <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                                    <Icons.MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
                                </Pressable>
                            )}
                        </View>
                    </Animated.View>

                    <Animated.View entering={HERO_ENTRY}>
                        <LinearGradient
                            colors={[colors.primaryDark, colors.primary, "#27856B"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.heroCard}
                        >
                            <View style={styles.heroOrbLarge} />
                            <View style={styles.heroOrbSmall} />
                            <View style={styles.heroCopy}>
                                <View style={styles.heroEyebrow}>
                                    <Icons.MaterialCommunityIcons name="shield-check" size={14} color="#C9F0DD" />
                                    <Text style={styles.heroEyebrowText}>Trusted home care</Text>
                                </View>
                                <Text style={styles.heroTitle}>A better day{`\n`}starts at home.</Text>
                                <Text style={styles.heroSubtitle}>
                                    Book a service or tell us what needs fixing.
                                </Text>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={() => categories[0] && openCategory(router, categories[0].id, true)}
                                    disabled={categories.length === 0}
                                    style={({ pressed }) => [styles.heroButton, pressed && styles.pressed, categories.length === 0 && styles.dimmed]}
                                >
                                    <Text style={styles.heroButtonText}>Explore services</Text>
                                    <Icons.MaterialCommunityIcons name="arrow-right" size={17} color={colors.primaryDark} />
                                </Pressable>
                            </View>
                            <View style={styles.heroIllustration}>
                                <Icons.MaterialCommunityIcons name="home-heart" size={72} color="#D9F3E6" />
                                <View style={styles.heroToolBadge}>
                                    <Icons.MaterialCommunityIcons name="hammer-wrench" size={19} color={colors.primaryDark} />
                                </View>
                            </View>
                        </LinearGradient>
                    </Animated.View>

                    <View style={styles.metricsRow}>
                        <Animated.View entering={METRIC_ENTRIES[0]} style={styles.metricCard}>
                            <View style={[styles.metricIcon, { backgroundColor: "#EAF1FF" }]}>
                                <Icons.MaterialCommunityIcons name="progress-clock" size={19} color="#3459A8" />
                            </View>
                            {requestsLoading ? (
                                <Skeleton width={42} height={23} />
                            ) : (
                                <Text style={styles.metricValue}>{requestsError ? "—" : activeCount}</Text>
                            )}
                            <Text style={styles.metricLabel}>In progress</Text>
                        </Animated.View>
                        <Animated.View entering={METRIC_ENTRIES[1]} style={styles.metricCard}>
                            <View style={[styles.metricIcon, { backgroundColor: colors.soft }]}>
                                <Icons.MaterialCommunityIcons name="check-circle-outline" size={19} color={colors.primary} />
                            </View>
                            {requestsLoading ? (
                                <Skeleton width={42} height={23} />
                            ) : (
                                <Text style={styles.metricValue}>{requestsError ? "—" : completedCount}</Text>
                            )}
                            <Text style={styles.metricLabel}>Completed</Text>
                        </Animated.View>
                    </View>

                    {requestTotal > 0 && (
                        <View style={styles.activitySummary}>
                            <View style={styles.summaryHeader}>
                                <Text style={styles.summaryTitle}>Service overview</Text>
                                <Text style={styles.summaryCount}>{requestTotal} total</Text>
                            </View>
                            <View style={styles.progressTrack}>
                                <View style={[styles.progressActive, { flex: activeCount }]} />
                                <View style={[styles.progressComplete, { flex: completedCount }]} />
                                <View style={[styles.progressCancelled, { flex: cancelledCount }]} />
                            </View>
                            <View style={styles.legendRow}>
                                <View style={styles.legendItem}>
                                    <View style={[styles.legendDot, { backgroundColor: "#5B83D1" }]} />
                                    <Text style={styles.legendText}>Active {activeCount}</Text>
                                </View>
                                <View style={styles.legendItem}>
                                    <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                                    <Text style={styles.legendText}>Completed {completedCount}</Text>
                                </View>
                                {cancelledCount > 0 && (
                                    <View style={styles.legendItem}>
                                        <View style={[styles.legendDot, { backgroundColor: "#B5C0BA" }]} />
                                        <Text style={styles.legendText}>Cancelled {cancelledCount}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    )}

                    <View style={styles.section}>
                        <SectionHeader
                            title="Find a service"
                            actionLabel={categories.length > 3 ? "See all" : undefined}
                            onAction={() => categories[0] && openCategory(router, categories[0].id, true)}
                        />
                        {categoriesLoading ? (
                            <View style={styles.categoryGrid}>
                                {[0, 1, 2, 3].map((item) => (
                                    <View key={item} style={styles.categorySkeleton}>
                                        <Skeleton width={48} height={48} />
                                        <Skeleton width="74%" height={10} />
                                    </View>
                                ))}
                            </View>
                        ) : categoriesError ? (
                            <Text style={styles.inlineError}>{errorMessage(categoriesError)}</Text>
                        ) : categories.length === 0 ? (
                            <EmptyState
                                icon="toolbox-outline"
                                title="No services available"
                                message="Service categories will appear here when they are available."
                            />
                        ) : (
                            <View style={styles.categoryGrid}>
                                {categories.slice(0, 3).map((category, index) => (
                                    <Animated.View
                                        key={category.id}
                                        entering={CATEGORY_ENTRIES[index]}
                                        style={styles.categoryItem}
                                    >
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel={`Browse ${category.name}`}
                                            onPress={() => openCategory(router, category.id)}
                                            style={({ pressed }) => [styles.categoryCard, pressed && styles.pressed]}
                                        >
                                            <IconBadge name={categoryIcon(category)} size={48} />
                                            <Text numberOfLines={1} style={styles.categoryLabel}>
                                                {category.name}
                                            </Text>
                                        </Pressable>
                                    </Animated.View>
                                ))}
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={() => openCategory(router, categories[0].id, true)}
                                    style={({ pressed }) => [styles.categoryCard, pressed && styles.pressed]}
                                >
                                    <View style={styles.allCategoriesIcon}>
                                        <Icons.MaterialCommunityIcons name="view-grid-outline" size={22} color={colors.primary} />
                                    </View>
                                    <Text style={styles.categoryLabel}>All services</Text>
                                </Pressable>
                            </View>
                        )}
                    </View>

                    <View style={styles.quickActions}>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => router.push("/(resident)/new-request")}
                            style={({ pressed }) => [styles.quickActionCard, pressed && styles.pressed]}
                        >
                            <View style={styles.quickActionIcon}>
                                <Icons.MaterialCommunityIcons name="clipboard-plus-outline" size={21} color={colors.primary} />
                            </View>
                            <View style={styles.quickActionCopy}>
                                <Text style={styles.quickActionTitle}>Create a request</Text>
                                <Text style={styles.quickActionSubtitle}>Something needs attention?</Text>
                            </View>
                            <Icons.MaterialCommunityIcons name="chevron-right" size={21} color={colors.muted} />
                        </Pressable>
                    </View>

                    <View style={styles.section}>
                        <SectionHeader
                            title={searchQuery ? "Matching services" : "Popular services"}
                            actionLabel={!searchQuery && categories.length > 0 ? "Browse all" : undefined}
                            onAction={() => categories[0] && openCategory(router, categories[0].id, true)}
                        />
                        {categoriesLoading ? (
                            <View style={styles.serviceSkeleton}>
                                {[0, 1].map((item) => (
                                    <View key={item} style={styles.serviceSkeletonRow}>
                                        <Skeleton width={54} height={54} />
                                        <View style={styles.serviceSkeletonCopy}>
                                            <Skeleton width="75%" height={12} />
                                            <Skeleton width="52%" height={10} />
                                        </View>
                                    </View>
                                ))}
                            </View>
                        ) : popularServices.length === 0 ? (
                            <EmptyState
                                icon="magnify"
                                title="No matching services"
                                message="Try a different search or browse all available services."
                            />
                        ) : (
                            popularServices.map(({ subcategory, category }, index) => (
                                <Animated.View
                                    key={subcategory.id}
                                    entering={SERVICE_ENTRIES[Math.min(index, SERVICE_ENTRIES.length - 1)]}
                                >
                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/service/[id]",
                                                params: {
                                                    id: String(subcategory.id),
                                                    categoryId: String(category.id),
                                                },
                                            })
                                        }
                                        style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
                                    >
                                        <IconBadge name={categoryIcon(category)} size={54} />
                                        <View style={styles.serviceCopy}>
                                            <Text numberOfLines={1} style={styles.serviceTitle}>
                                                {subcategory.name}
                                            </Text>
                                            <Text numberOfLines={1} style={styles.serviceCategory}>
                                                {category.name} · {subcategory.pricing_type === "fixed" ? "Fixed price" : `Per ${subcategory.unit_label}`}
                                            </Text>
                                            <Text style={styles.servicePrice}>
                                                From {formatCurrency(subcategory.base_price)}
                                            </Text>
                                        </View>
                                        <View style={styles.serviceArrow}>
                                            <Icons.MaterialCommunityIcons name="arrow-up-right" size={17} color={colors.primary} />
                                        </View>
                                    </Pressable>
                                </Animated.View>
                            ))
                        )}
                    </View>

                    <View style={styles.section}>
                        <SectionHeader
                            title="Recent activity"
                            actionLabel={requests.length > 0 ? "See requests" : undefined}
                            onAction={() => router.push("/(resident)/(tabs)/requests")}
                        />
                        {requestsLoading ? (
                            <View style={styles.serviceSkeleton}>
                                <Skeleton width="100%" height={82} />
                            </View>
                        ) : requestsError ? (
                            <ErrorText>{errorMessage(requestsError)}</ErrorText>
                        ) : recentRequests.length === 0 ? (
                            <View style={styles.emptyActivity}>
                                <Icons.MaterialCommunityIcons name="clipboard-text-outline" size={22} color={colors.muted} />
                                <Text style={styles.emptyActivityText}>Your service requests will appear here.</Text>
                            </View>
                        ) : (
                            recentRequests.map((request, index) => (
                                <Animated.View key={request.id} entering={ACTIVITY_ENTRIES[index]}>
                                    <Pressable
                                        onPress={() =>
                                            router.push({
                                                pathname: "/(resident)/requests/[id]",
                                                params: { id: String(request.id) },
                                            })
                                        }
                                        style={({ pressed }) => [styles.activityCard, pressed && styles.pressed]}
                                    >
                                        <View style={styles.activityLeading}>
                                            <Icons.MaterialCommunityIcons name={categoryIcon(request.category)} size={20} color={colors.primary} />
                                        </View>
                                        <View style={styles.activityCopy}>
                                            <Text numberOfLines={1} style={styles.activityTitle}>{request.title}</Text>
                                            <Text style={styles.activityMeta}>
                                                {request.category.name} · {new Date(request.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                                            </Text>
                                        </View>
                                        <Icons.MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
                                    </Pressable>
                                </Animated.View>
                            ))
                        )}
                    </View>
                </ScrollView>
            </SafeAreaView>
            <Pressable
                onPress={() => setAiChatOpen(true)}
                style={styles.fab}
            >
                <MaterialCommunityIcons
                    name="robot-happy-outline"
                    size={20}
                    color={colors.onPrimary}
                />
                <Text style={styles.fabText}>Ask AI</Text>
            </Pressable>

            <AIChatbotModal
                visible={aiChatOpen}
                onClose={() => setAiChatOpen(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safeArea: { flex: 1 },

    topGradient: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 330,
    },

    scrollContent: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.md,
        paddingBottom: 126,
        gap: 22,
    },

    headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    headerCopy: { flex: 1 },
    greetingLabel: { fontSize: 13, fontWeight: "600", color: colors.muted },
    userName: { marginTop: 1, fontSize: 25, lineHeight: 31, fontWeight: "800", letterSpacing: -0.5, color: colors.text },
    headerHint: { fontSize: 12, marginTop: 2, color: colors.muted },

    iconCircle: {
        width: 42, height: 42, borderRadius: 16,
        backgroundColor: colors.card,
        alignItems: "center", justifyContent: "center",
        borderWidth: 1, borderColor: colors.border,
        ...cardShadow,
    },

    notificationDot: {
        position: "absolute", top: 8, right: 8,
        width: 7, height: 7, borderRadius: 4,
        backgroundColor: colors.danger,
        borderWidth: 1, borderColor: colors.card,
    },

    searchRow: { flexDirection: "row" },

    searchInputWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        height: 52,
        paddingHorizontal: 16,
        backgroundColor: colors.card,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    searchInput: { flex: 1, minWidth: 0, fontSize: 14, color: colors.text },

    heroCard: {
        minHeight: 206,
        borderRadius: 26,
        paddingHorizontal: 20,
        paddingVertical: 21,
        overflow: "hidden",
        justifyContent: "center",
        ...cardShadow,
    },

    heroCopy: { zIndex: 2, maxWidth: "68%", gap: 8 },
    heroEyebrow: { flexDirection: "row", alignItems: "center", gap: 6 },
    heroEyebrowText: { color: "#C9F0DD", fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
    heroTitle: { color: "#FFFFFF", fontSize: 23, lineHeight: 28, fontWeight: "800", letterSpacing: -0.4 },
    heroSubtitle: { color: "#D2E8DE", fontSize: 12, lineHeight: 17, maxWidth: 210 },

    heroButton: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 5,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 13,
        backgroundColor: "#FFFFFF",
    },

    heroButtonText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },

    heroIllustration: {
        position: "absolute",
        right: 10,
        bottom: 28,
        width: 72,
        height: 72,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 32,
        backgroundColor: "rgba(255,255,255,0.12)",
        transform: [{ rotate: "6deg" }],
    },

    heroToolBadge: {
        position: "absolute",
        right: -3,
        bottom: -3,
        width: 36,
        height: 36,
        borderRadius: 13,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        transform: [{ rotate: "-6deg" }],
    },

    heroOrbLarge: {
        position: "absolute", width: 210, height: 210, borderRadius: 105,
        top: -110, right: -25, backgroundColor: "rgba(255,255,255,0.055)",
    },

    heroOrbSmall: {
        position: "absolute", width: 95, height: 95, borderRadius: 48,
        bottom: -52, right: 95, backgroundColor: "rgba(255,255,255,0.07)",
    },

    metricsRow: { flexDirection: "row", gap: 12 },

    metricCard: {
        flex: 1,
        minHeight: 116,
        padding: 14,
        borderRadius: 20,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 6,
        ...cardShadow,
    },

    metricIcon: {
        width: 34, height: 34, borderRadius: 12,
        alignItems: "center", justifyContent: "center",
    },

    metricValue: { color: colors.text, fontSize: 21, lineHeight: 24, fontWeight: "800" },
    metricLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },

    activitySummary: {
        padding: 16,
        borderRadius: 20,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 12,
        ...cardShadow,
    },

    summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    summaryTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
    summaryCount: { color: colors.muted, fontSize: 12, fontWeight: "600" },
    progressTrack: { height: 8, borderRadius: 8, overflow: "hidden", flexDirection: "row", gap: 3 },
    progressActive: { backgroundColor: "#5B83D1", borderRadius: 8 },
    progressComplete: { backgroundColor: colors.primary, borderRadius: 8 },
    progressCancelled: { backgroundColor: "#B5C0BA", borderRadius: 8 },
    legendRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
    legendDot: { width: 7, height: 7, borderRadius: 4 },
    legendText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
    section: { gap: 13 },
    categoryGrid: { flexDirection: "row", gap: 9 },
    categoryItem: { flex: 1 },

    categoryCard: {
        minHeight: 98,
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 5,
        paddingVertical: 12,
        borderRadius: 19,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        ...cardShadow,
    },

    allCategoriesIcon: {
        width: 48, height: 48, borderRadius: 16,
        backgroundColor: colors.soft,
        alignItems: "center", justifyContent: "center",
    },

    categoryLabel: { color: colors.text, fontSize: 10, fontWeight: "700", textAlign: "center" },

    categorySkeleton: {
        flex: 1,
        minHeight: 98,
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        padding: 12,
        borderRadius: 19,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
    },

    quickActions: { gap: 10 },

    quickActionCard: {
        flexDirection: "row", alignItems: "center", gap: 12,
        paddingHorizontal: 15, paddingVertical: 14,
        borderRadius: 18, backgroundColor: "#EAF4EF",
        borderWidth: 1, borderColor: "#D9EBE1",
    },

    quickActionIcon: {
        width: 40, height: 40, borderRadius: 14,
        alignItems: "center", justifyContent: "center", backgroundColor: colors.card,
    },

    quickActionCopy: { flex: 1, gap: 3 },
    quickActionTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
    quickActionSubtitle: { color: colors.muted, fontSize: 11 },
    serviceSkeleton: { gap: 10 },

    serviceSkeletonRow: {
        flexDirection: "row", alignItems: "center", gap: 12,
        padding: 14, borderRadius: 19, backgroundColor: colors.card,
        borderWidth: 1, borderColor: colors.border,
    },

    serviceSkeletonCopy: { flex: 1, gap: 9 },

    serviceCard: {
        flexDirection: "row", alignItems: "center", gap: 12,
        padding: 13, borderRadius: 20,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
        ...cardShadow,
    },

    serviceCopy: { flex: 1, minWidth: 0, gap: 4 },
    serviceTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
    serviceCategory: { color: colors.muted, fontSize: 11 },
    servicePrice: { color: colors.primary, fontSize: 12, fontWeight: "800" },

    serviceArrow: {
        width: 30, height: 30, borderRadius: 11,
        backgroundColor: colors.soft, alignItems: "center", justifyContent: "center",
    },

    emptyActivity: {
        flexDirection: "row", alignItems: "center", gap: 10,
        padding: 16, borderRadius: 18,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    },

    emptyActivityText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18 },

    activityCard: {
        flexDirection: "row", alignItems: "center", gap: 12,
        padding: 13, borderRadius: 18,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    },

    activityLeading: {
        width: 38, height: 38, borderRadius: 13,
        backgroundColor: colors.soft, alignItems: "center", justifyContent: "center",
    },

    activityCopy: { flex: 1, minWidth: 0, gap: 4 },
    activityTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
    activityMeta: { color: colors.muted, fontSize: 11 },

    inlineError: {
        color: colors.danger,
        backgroundColor: "#FDECEA",
        padding: 13,
        borderRadius: 14,
        fontSize: 13,
        lineHeight: 18,
    },

    pressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
    dimmed: { opacity: 0.5 },

    fab: {
        position: "absolute",
        right: 18,
        bottom: 20,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: colors.primary,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 999,
        elevation: 6,
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
    },

    fabText: {
        color: colors.onPrimary,
        fontSize: 13,
        fontWeight: "800",
    },
});
