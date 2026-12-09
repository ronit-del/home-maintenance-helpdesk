import * as Icons from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, colors, radius } from "@/components/ui";
import { formatCurrency } from "@/lib/types";

export default function BookingConfirmedScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{
        bookingId: string;
        serviceName: string;
        scheduledDate: string;
        scheduledSlot: string;
        addressDisplay: string;
        grandTotal: string;
        paymentMethod: string;
    }>();

    return (
        <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
            <View style={styles.topBar}>
                <Pressable
                    onPress={() => router.replace("/(resident)/(tabs)/home")}
                    style={styles.roundBtn}
                >
                    <Icons.MaterialCommunityIcons
                        name="arrow-left"
                        size={20}
                        color={colors.text}
                    />
                </Pressable>
                <Text style={styles.headerTitle}>Booking Confirmed</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Success Badge Card */}
                <View style={styles.cardCenter}>
                    <View style={styles.checkCircle}>
                        <Icons.MaterialCommunityIcons
                            name="check"
                            size={38}
                            color="#FFFFFF"
                        />
                    </View>
                    <Text style={styles.confirmedTitle}>Your Booking is</Text>
                    <Text style={styles.confirmedHighlight}>Confirmed!</Text>
                    <Text style={styles.bookingIdText}>
                        {params.bookingId
                            ? `Booking ID: #CH${String(params.bookingId).padStart(4, "0")}`
                            : "Booking reference unavailable"}
                    </Text>
                    <Text style={styles.subText}>
                        A verified technician will be assigned shortly.
                    </Text>
                </View>

                {/* Booking Details Card */}
                <View style={styles.card}>
                    <Text style={styles.cardSectionTitle}>Booking Details</Text>

                    <View style={styles.detailRow}>
                        <Icons.MaterialCommunityIcons
                            name="calendar-outline"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={styles.detailText}>{params.scheduledDate}</Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Icons.MaterialCommunityIcons
                            name="clock-outline"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={styles.detailText}>{params.scheduledSlot}</Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Icons.MaterialCommunityIcons
                            name="briefcase-check-outline"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={styles.detailText}>{params.serviceName}</Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Icons.MaterialCommunityIcons
                            name="map-marker-outline"
                            size={18}
                            color={colors.primary}
                        />
                        <Text style={[styles.detailText, { flex: 1 }]}>
                            {params.addressDisplay}
                        </Text>
                    </View>

                    <View style={styles.detailRow}>
                        <Icons.MaterialCommunityIcons
                            name="currency-inr"
                            size={18}
                            color={colors.primary}
                        />
                        <Text
                            style={[
                                styles.detailText,
                                { fontWeight: "700", color: colors.text },
                            ]}
                        >
                            {formatCurrency(params.grandTotal || "0")}
                        </Text>
                    </View>
                </View>

                {/* Payment Method Card */}
                <View style={styles.card}>
                    <Text style={styles.cardSectionTitle}>Payment Method</Text>
                    <View
                        style={{
                            flexDirection: "row",
                            justifyContent: "space-between",
                            alignItems: "center",
                        }}
                    >
                        <View
                            style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                        >
                            <Icons.MaterialCommunityIcons
                                name="credit-card-check-outline"
                                size={20}
                                color={colors.primary}
                            />
                            <Text style={styles.detailText}>{params.paymentMethod}</Text>
                        </View>
                        <Text
                            style={{ fontSize: 15, fontWeight: "700", color: colors.text }}
                        >
                            {formatCurrency(params.grandTotal || "0")}
                        </Text>
                    </View>
                </View>
            </ScrollView>

            {/* Bottom Button */}
            <View style={styles.bottomBar}>
                <Button
                    onPress={() => router.replace("/(resident)/(tabs)/requests")}
                    label="View my requests"
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },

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
    },

    headerTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
    scrollContent: { padding: 20, gap: 16 },

    cardCenter: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 24,
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.border,
        gap: 4,
    },

    checkCircle: {
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: "#10B981",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
    },

    confirmedTitle: { fontSize: 20, fontWeight: "700", color: colors.text },
    confirmedHighlight: { fontSize: 22, fontWeight: "800", color: "#10B981" },

    bookingIdText: {
        fontSize: 14,
        fontWeight: "700",
        color: colors.text,
        marginTop: 6,
    },

    subText: {
        fontSize: 13,
        color: colors.muted,
        textAlign: "center",
        marginTop: 2,
    },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 18,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },

    cardSectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
    detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    detailText: { fontSize: 14, color: colors.muted },

    bottomBar: {
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
});
