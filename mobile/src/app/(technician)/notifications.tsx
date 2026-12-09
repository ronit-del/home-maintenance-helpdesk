import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardShadow, colors, radius } from "@/components/ui";
import {
    notificationService,
    type NotificationItem,
} from "@/services/notificationService";

export default function TechnicianNotificationsScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();

    const { data: notifications = [], isLoading } = useQuery({
        queryKey: ["notifications"],
        queryFn: () => notificationService.list(),
    });

    const markRead = useMutation({
        mutationFn: (id: number) => notificationService.markRead(id),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    });

    const markAllRead = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    });

    const handlePress = (item: NotificationItem) => {
        if (!item.is_read) {
            markRead.mutate(item.id);
        }
        router.push("/(technician)/(tabs)/requests");
    };

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                {/* Header */}
                <View style={styles.topBar}>
                    <Pressable onPress={() => router.back()} style={styles.roundBtn}>
                        <Icons.MaterialCommunityIcons
                            name="arrow-left"
                            size={20}
                            color={colors.text}
                        />
                    </Pressable>
                    <Text style={styles.headerTitle}>Notifications</Text>
                    <Pressable
                        onPress={() => markAllRead.mutate()}
                        style={styles.markAllBtn}
                    >
                        <Text style={styles.markAllText}>Read all</Text>
                    </Pressable>
                </View>

                <ScrollView
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                >
                    {isLoading ? (
                        <Text style={{ color: colors.muted }}>
                            Loading notifications...
                        </Text>
                    ) : notifications.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Icons.MaterialCommunityIcons
                                name="bell-sleep-outline"
                                size={34}
                                color={colors.primary}
                            />
                            <Text style={{ color: colors.muted, fontSize: 14 }}>
                                No notifications yet.
                            </Text>
                        </View>
                    ) : (
                        notifications.map((item) => (
                            <Pressable
                                key={item.id}
                                onPress={() => handlePress(item)}
                                style={[
                                    styles.card,
                                    !item.is_read && {
                                        borderColor: colors.primary,
                                        backgroundColor: "#F0FDF9",
                                    },
                                ]}
                            >
                                <View style={styles.iconCircle}>
                                    <Icons.MaterialCommunityIcons
                                        name={
                                            item.type === "job_assigned"
                                                ? "wrench-clock"
                                                : "bell-ring-outline"
                                        }
                                        size={20}
                                        color={colors.primary}
                                    />
                                </View>
                                <View style={{ flex: 1, gap: 4 }}>
                                    <View
                                        style={{
                                            flexDirection: "row",
                                            alignItems: "center",
                                            gap: 6,
                                        }}
                                    >
                                        <Text style={styles.cardTitle}>{item.title}</Text>
                                        {!item.is_read && <View style={styles.unreadDot} />}
                                    </View>
                                    <Text style={styles.cardBody}>{item.body}</Text>
                                </View>
                            </Pressable>
                        ))
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    topGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 240 },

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

    markAllBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: colors.soft,
    },

    markAllText: { fontSize: 12, fontWeight: "700", color: colors.primary },
    listContent: { padding: 20, gap: 12, paddingBottom: 40 },

    emptyCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 28,
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },

    card: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    cardTitle: { fontSize: 14, fontWeight: "700", color: colors.text, flex: 1 },

    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.primary,
    },

    cardBody: { fontSize: 13, color: colors.muted, lineHeight: 18 },
});
