import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardShadow, colors, radius } from "@/components/ui";
import {
    formatAddress,
    formatCurrency,
} from "@/lib/types";
import { notificationService, requestService } from "@/services";
import { useAuth } from "@/services/auth";
import { useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AIChatbotModal } from "@/components/AIChatbotModal";

export default function TechnicianHome() {
    const router = useRouter();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [aiChatOpen, setAiChatOpen] = useState(false);

    const { data: jobs = [] } = useQuery({
        queryKey: ["technician-jobs"],
        queryFn: () => requestService.list(),
        refetchInterval: 15000, // Fallback sync alongside WebSocket
    });

    const { data: notifications = [] } = useQuery({
        queryKey: ["notifications"],
        queryFn: () => notificationService.list(),
    });

    const acceptMutation = useMutation({
        mutationFn: (id: number) => requestService.acceptJob(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["technician-jobs"] });
            queryClient.invalidateQueries({ queryKey: ["requests"] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });

    const pendingAcceptance = jobs.filter(
        (j) => j.status === "assigned" && !j.accepted_at,
    );
    const activeJobs = jobs.filter(
        (j) =>
            (j.status === "assigned" && Boolean(j.accepted_at)) ||
            j.status === "in_progress",
    );
    const completedJobs = jobs.filter(
        (j) => j.status === "resolved" || j.status === "closed",
    );
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header with Notification Bell */}
                    <View style={styles.headerRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.roleLabel}>Technician Dashboard</Text>
                            <Text style={styles.userName}>{user?.name || "Specialist"}</Text>
                        </View>

                        <Pressable
                            onPress={() => router.push("/(technician)/notifications")}
                            style={styles.iconCircle}
                        >
                            <Icons.MaterialCommunityIcons
                                name="bell-outline"
                                size={22}
                                color={colors.text}
                            />
                            {unreadCount > 0 && (
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>
                                        {unreadCount > 9 ? "9+" : unreadCount}
                                    </Text>
                                </View>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={() => router.push("/(technician)/(tabs)/profile")}
                            style={[
                                styles.iconCircle,
                                {
                                    backgroundColor: colors.primary,
                                    borderColor: colors.primary,
                                },
                            ]}
                        >
                            <Icons.MaterialCommunityIcons
                                name="account-wrench"
                                size={22}
                                color={colors.onPrimary}
                            />
                        </Pressable>
                    </View>

                    {/* Stats Row */}
                    <View style={styles.statsRow}>
                        <View style={styles.statCard}>
                            <Text style={styles.statNum}>{pendingAcceptance.length}</Text>
                            <Text style={styles.statLabel}>New Offers</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statNum}>{activeJobs.length}</Text>
                            <Text style={styles.statLabel}>In Progress</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statNum}>{completedJobs.length}</Text>
                            <Text style={styles.statLabel}>Completed</Text>
                        </View>
                    </View>

                    {/* New Assigned Requests Needing Immediate Response */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Awaiting Your Response</Text>
                            <Pressable
                                onPress={() => router.push("/(technician)/(tabs)/requests")}
                            >
                                <Text style={styles.viewAll}>All Requests</Text>
                            </Pressable>
                        </View>

                        {pendingAcceptance.length === 0 ? (
                            <View style={styles.emptyCard}>
                                <Icons.MaterialCommunityIcons
                                    name="check-decagram"
                                    size={32}
                                    color={colors.primary}
                                />
                                <Text style={styles.emptyText}>
                                    No new requests waiting. New assignments will appear here
                                    automatically.
                                </Text>
                            </View>
                        ) : (
                            pendingAcceptance.map((job) => (
                                <View key={job.id} style={styles.jobCard}>
                                    <View style={styles.jobTop}>
                                        <Text style={styles.jobTitle} numberOfLines={1}>
                                            #{job.id} · {job.title}
                                        </Text>
                                        <Text style={styles.jobPrice}>
                                            {formatCurrency(job.estimated_total)}
                                        </Text>
                                    </View>

                                    <View style={styles.metaRow}>
                                        <Icons.MaterialCommunityIcons
                                            name="map-marker-outline"
                                            size={15}
                                            color={colors.primary}
                                        />
                                        <Text style={styles.jobMeta} numberOfLines={2}>
                                            {formatAddress(job.address)}
                                        </Text>
                                    </View>

                                    <View style={styles.actionRow}>
                                        <Pressable
                                            onPress={() =>
                                                router.push("/(technician)/(tabs)/requests")
                                            }
                                            style={styles.declineOutlineBtn}
                                        >
                                            <Text style={styles.declineOutlineText}>
                                                Review / Decline
                                            </Text>
                                        </Pressable>
                                        <Pressable
                                            onPress={() => acceptMutation.mutate(job.id)}
                                            disabled={acceptMutation.isPending}
                                            style={styles.acceptBtn}
                                        >
                                            <Text style={styles.acceptBtnText}>
                                                {acceptMutation.isPending
                                                    ? "Accepting..."
                                                    : "Accept Job"}
                                            </Text>
                                        </Pressable>
                                    </View>
                                </View>
                            ))
                        )}
                    </View>

                    {/* Active In-Progress Jobs Preview */}
                    {activeJobs.length > 0 && (
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Active Jobs</Text>
                                <Pressable
                                    onPress={() => router.push("/(technician)/(tabs)/requests")}
                                >
                                    <Text style={styles.viewAll}>Manage</Text>
                                </Pressable>
                            </View>

                            {activeJobs.slice(0, 3).map((job) => (
                                <Pressable
                                    key={job.id}
                                    onPress={() => router.push("/(technician)/(tabs)/requests")}
                                    style={styles.jobCard}
                                >
                                    <View style={styles.jobTop}>
                                        <Text style={styles.jobTitle} numberOfLines={1}>
                                            #{job.id} · {job.title}
                                        </Text>
                                        <View style={styles.activeBadge}>
                                            <Text style={styles.activeBadgeText}>
                                                {job.status === "in_progress"
                                                    ? "IN PROGRESS"
                                                    : "ACCEPTED"}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.jobMeta} numberOfLines={1}>
                                        {formatAddress(job.address)}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    )}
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
    topGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 240 },
    scrollContent: { padding: 20, paddingBottom: 110, gap: 18 },
    headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    roleLabel: { fontSize: 13, color: colors.softText, fontWeight: "600" },
    userName: { fontSize: 22, fontWeight: "800", color: colors.text },

    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    badge: {
        position: "absolute",
        top: -2,
        right: -2,
        backgroundColor: colors.danger,
        borderRadius: 10,
        minWidth: 18,
        height: 18,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
    },

    badgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
    statsRow: { flexDirection: "row", gap: 10 },

    statCard: {
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 14,
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    statNum: { fontSize: 22, fontWeight: "800", color: colors.primary },
    statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
    section: { gap: 12 },

    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    viewAll: { fontSize: 13, fontWeight: "700", color: colors.primary },

    emptyCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 24,
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },

    emptyText: {
        color: colors.muted,
        fontSize: 13,
        textAlign: "center",
        lineHeight: 19,
    },

    jobCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    jobTop: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
    },

    jobTitle: { fontSize: 15, fontWeight: "700", color: colors.text, flex: 1 },
    jobPrice: { fontSize: 15, fontWeight: "800", color: colors.primary },
    metaRow: { flexDirection: "row", alignItems: "flex-start", gap: 5 },
    jobMeta: { flex: 1, fontSize: 13, color: colors.muted, lineHeight: 18 },
    actionRow: { flexDirection: "row", gap: 10, marginTop: 6 },

    declineOutlineBtn: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 999,
        backgroundColor: colors.soft,
        alignItems: "center",
    },

    declineOutlineText: {
        fontSize: 13,
        fontWeight: "700",
        color: colors.primary,
    },

    acceptBtn: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 999,
        backgroundColor: colors.primary,
        alignItems: "center",
    },

    acceptBtnText: { fontSize: 13, fontWeight: "700", color: colors.onPrimary },

    activeBadge: {
        backgroundColor: colors.soft,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 999,
    },

    activeBadgeText: {
        fontSize: 10,
        fontWeight: "800",
        color: colors.primary,
    },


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
