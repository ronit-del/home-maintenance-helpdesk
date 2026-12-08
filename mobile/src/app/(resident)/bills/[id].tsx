import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, ErrorText, cardShadow, colors, radius } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { errorMessage } from "@/services";
import { billService } from "@/services/billService";

export default function BillDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const billId = Number(id);
    const router = useRouter();
    const queryClient = useQueryClient();
    const [justPaid, setJustPaid] = useState(false);

    const { data: bill, isLoading } = useQuery({
        queryKey: ["bill", billId],
        queryFn: () => billService.getById(billId),
        enabled: Number.isFinite(billId),
    });

    const payMutation = useMutation({
        mutationFn: () => billService.payOnline(billId),
        onSuccess: (updatedBill) => {
            setJustPaid(true);
            queryClient.setQueryData(["bill", billId], updatedBill);
            queryClient.invalidateQueries({ queryKey: ["bills"] });
            queryClient.invalidateQueries({ queryKey: ["requests"] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });

    const isPending = bill?.payment_status === "pending";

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
                        <MaterialCommunityIcons name="arrow-left" size={20} color={colors.text} />
                    </Pressable>
                    <Text style={styles.headerTitle}>Invoice #{billId}</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {isLoading || !bill ? (
                        <Text style={{ color: colors.muted }}>Loading invoice details...</Text>
                    ) : (
                        <>
                            {justPaid && (
                                <View style={styles.successBanner}>
                                    <MaterialCommunityIcons
                                        name="check-circle"
                                        size={22}
                                        color={colors.primary}
                                    />
                                    <Text style={styles.successText}>
                                        Payment confirmed! Your technician and manager have been notified.
                                    </Text>
                                </View>
                            )}

                            {/* Status & Balance Card */}
                            <View style={styles.heroCard}>
                                <View
                                    style={[
                                        styles.badge,
                                        isPending ? styles.badgePending : styles.badgePaid,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            { color: isPending ? "#B45309" : colors.primary },
                                        ]}
                                    >
                                        {isPending ? "REMAINING BALANCE DUE" : "INVOICE PAID"}
                                    </Text>
                                </View>

                                <Text style={styles.heroAmount}>
                                    {formatCurrency(isPending ? bill.balance_due : bill.final_total)}
                                </Text>

                                <Text style={styles.heroSub}>
                                    For Service Request #{bill.request_id} ·{" "}
                                    {new Date(bill.created_at).toLocaleDateString()}
                                </Text>
                            </View>

                            {/* Technician Work Summary */}
                            {bill.work_notes && (
                                <View style={styles.card}>
                                    <Text style={styles.sectionTitle}>Technician Work Summary</Text>
                                    <Text style={styles.notesText}>{bill.work_notes}</Text>
                                </View>
                            )}

                            {/* Itemized Breakdown */}
                            <View style={styles.card}>
                                <Text style={styles.sectionTitle}>Itemized Charges</Text>

                                <View style={styles.lineRow}>
                                    <Text style={styles.lineLabel}>Booked Service Estimate</Text>
                                    <Text style={styles.lineVal}>
                                        {formatCurrency(bill.base_amount)}
                                    </Text>
                                </View>

                                {bill.extra_items && bill.extra_items.length > 0 && (
                                    <>
                                        <Text style={styles.subGroupTitle}>
                                            On-Site Parts & Additional Labor
                                        </Text>
                                        {bill.extra_items.map((item, idx) => (
                                            <View key={`${item.name}-${idx}`} style={styles.lineRow}>
                                                <Text style={styles.lineLabel}>• {item.name}</Text>
                                                <Text style={styles.lineVal}>
                                                    +{formatCurrency(item.amount)}
                                                </Text>
                                            </View>
                                        ))}
                                    </>
                                )}

                                <View style={styles.divider} />

                                <View style={styles.lineRow}>
                                    <Text style={styles.boldLabel}>Final Total</Text>
                                    <Text style={styles.boldVal}>
                                        {formatCurrency(bill.final_total)}
                                    </Text>
                                </View>

                                {Number(bill.already_paid) > 0 && (
                                    <View style={styles.lineRow}>
                                        <Text style={[styles.lineLabel, { color: colors.primary }]}>
                                            Already Paid Online
                                        </Text>
                                        <Text style={[styles.lineVal, { color: colors.primary }]}>
                                            -{formatCurrency(bill.already_paid)}
                                        </Text>
                                    </View>
                                )}

                                <View style={styles.balanceStrip}>
                                    <Text style={styles.balanceLabel}>
                                        {isPending ? "Balance Due Now" : "Balance Remaining"}
                                    </Text>
                                    <Text style={styles.balanceVal}>
                                        {formatCurrency(isPending ? bill.balance_due : 0)}
                                    </Text>
                                </View>
                            </View>

                            {payMutation.error ? (
                                <ErrorText>{errorMessage(payMutation.error)}</ErrorText>
                            ) : null}

                            {/* Pay Remaining Balance Action */}
                            {isPending ? (
                                <Button
                                    label={`Pay Remaining Balance (${formatCurrency(bill.balance_due)})`}
                                    onPress={() => payMutation.mutate()}
                                    loading={payMutation.isPending}
                                />
                            ) : (
                                <View style={styles.receiptMeta}>
                                    <MaterialCommunityIcons
                                        name="shield-check"
                                        size={18}
                                        color={colors.primary}
                                    />
                                    <Text style={styles.receiptMetaText}>
                                        Paid via{" "}
                                        {(bill.payment_method || "online")
                                            .replace(/_/g, " ")
                                            .toUpperCase()}
                                        {bill.paid_at
                                            ? ` on ${new Date(bill.paid_at).toLocaleString()}`
                                            : ""}
                                    </Text>
                                </View>
                            )}
                        </>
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
    scrollContent: { padding: 20, gap: 14, paddingBottom: 48 },
    successBanner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: "#ECFDF5",
        padding: 14,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: "#A7F3D0",
    },
    successText: { flex: 1, fontSize: 13, fontWeight: "600", color: "#065F46" },
    heroCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 20,
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },
    badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    badgePending: { backgroundColor: "#FEF3C7" },
    badgePaid: { backgroundColor: colors.soft },
    badgeText: { fontSize: 11, fontWeight: "800" },
    heroAmount: { fontSize: 32, fontWeight: "800", color: colors.text },
    heroSub: { fontSize: 13, color: colors.muted },
    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },
    sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
    subGroupTitle: {
        fontSize: 12,
        fontWeight: "700",
        color: colors.muted,
        marginTop: 4,
    },
    notesText: { fontSize: 13, color: colors.muted, lineHeight: 20 },
    lineRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    lineLabel: { fontSize: 13, color: colors.muted, flex: 1 },
    lineVal: { fontSize: 14, fontWeight: "600", color: colors.text },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
    boldLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
    boldVal: { fontSize: 16, fontWeight: "800", color: colors.text },
    balanceStrip: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: colors.soft,
        padding: 12,
        borderRadius: 12,
        marginTop: 4,
    },
    balanceLabel: { fontSize: 14, fontWeight: "700", color: colors.primary },
    balanceVal: { fontSize: 18, fontWeight: "800", color: colors.primary },
    receiptMeta: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
    },
    receiptMetaText: { fontSize: 12, fontWeight: "600", color: colors.muted },
});