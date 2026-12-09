import * as Icons from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cardShadow, colors, radius } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { billService } from "@/services/billService";

type BillFilter = "all" | "pending" | "paid";

export default function ResidentBillsScreen() {
    const router = useRouter();
    const [filter, setFilter] = useState<BillFilter>("all");

    const { data: bills = [], isLoading } = useQuery({
        queryKey: ["bills"],
        queryFn: billService.listMine,
    });

    const totalPendingAmount = useMemo(
        () =>
            bills
                .filter((b) => b.payment_status === "pending")
                .reduce((sum, b) => sum + Number(b.balance_due || 0), 0),
        [bills],
    );

    const filteredBills = bills.filter((b) => {
        if (filter === "pending") return b.payment_status === "pending";
        if (filter === "paid") return b.payment_status === "paid";
        return true;
    });

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Bills & Invoices</Text>
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Total Pending Balance Banner */}
                    <View style={styles.summaryCard}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.summaryLabel}>Total Balance Due</Text>
                            <Text style={styles.summaryAmount}>
                                {formatCurrency(totalPendingAmount)}
                            </Text>
                            <Text style={styles.summaryHint}>
                                {totalPendingAmount > 0
                                    ? "Tap an unpaid invoice below to settle online"
                                    : "All your service invoices are settled"}
                            </Text>
                        </View>
                        <View style={styles.summaryIconBox}>
                            <Icons.MaterialCommunityIcons
                                name={totalPendingAmount > 0 ? "receipt-text-clock" : "check-decagram"}
                                size={28}
                                color={colors.primary}
                            />
                        </View>
                    </View>

                    {/* Filter Chips */}
                    <View style={styles.filterRow}>
                        {[
                            { key: "all", label: `All (${bills.length})` },
                            {
                                key: "pending",
                                label: `Due (${bills.filter((b) => b.payment_status === "pending").length})`,
                            },
                            {
                                key: "paid",
                                label: `Paid (${bills.filter((b) => b.payment_status === "paid").length})`,
                            },
                        ].map((pill) => {
                            const active = filter === pill.key;
                            return (
                                <Pressable
                                    key={pill.key}
                                    onPress={() => setFilter(pill.key as BillFilter)}
                                    style={[
                                        styles.chip,
                                        active && {
                                            backgroundColor: colors.primary,
                                            borderColor: colors.primary,
                                        },
                                    ]}
                                >
                                    <Text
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
                    </View>

                    {/* Invoices List */}
                    {isLoading ? (
                        <Text style={{ color: colors.muted }}>Loading invoices...</Text>
                    ) : filteredBills.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Icons.MaterialCommunityIcons
                                name="file-document-outline"
                                size={34}
                                color={colors.primary}
                            />
                            <Text style={{ color: colors.muted, fontSize: 14, textAlign: "center" }}>
                                No invoices found in this category.
                            </Text>
                        </View>
                    ) : (
                        filteredBills.map((bill) => {
                            const isPending = bill.payment_status === "pending";
                            return (
                                <Pressable
                                    key={bill.id}
                                    onPress={() => router.push(`/(resident)/bills/${bill.id}`)}
                                    style={[
                                        styles.billCard,
                                        isPending && { borderColor: "#F59E0B", borderWidth: 1.5 },
                                    ]}
                                >
                                    <View style={styles.cardTop}>
                                        <View>
                                            <Text style={styles.invoiceId}>
                                                Invoice #{bill.id} · Request #{bill.request_id}
                                            </Text>
                                            <Text style={styles.dateText}>
                                                {new Date(bill.created_at).toLocaleDateString()}
                                            </Text>
                                        </View>

                                        <View
                                            style={[
                                                styles.statusPill,
                                                isPending ? styles.pillPending : styles.pillPaid,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusPillText,
                                                    { color: isPending ? "#B45309" : colors.primary },
                                                ]}
                                            >
                                                {isPending ? "PAYMENT DUE" : "PAID"}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.amountRow}>
                                        <View>
                                            <Text style={styles.smallLabel}>Final Bill Total</Text>
                                            <Text style={styles.totalVal}>
                                                {formatCurrency(bill.final_total)}
                                            </Text>
                                        </View>

                                        {isPending ? (
                                            <View style={styles.payNowPill}>
                                                <Text style={styles.payNowText}>
                                                    Pay {formatCurrency(bill.balance_due)} →
                                                </Text>
                                            </View>
                                        ) : (
                                            <Text style={styles.paidMethodText}>
                                                Via{" "}
                                                {(bill.payment_method || "online")
                                                    .replace(/_/g, " ")
                                                    .toUpperCase()}
                                            </Text>
                                        )}
                                    </View>
                                </Pressable>
                            );
                        })
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    topGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 240 },
    header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 },
    headerTitle: { fontSize: 22, fontWeight: "800", color: colors.text },
    scrollContent: { padding: 20, paddingTop: 8, paddingBottom: 110, gap: 14 },

    summaryCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 18,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    summaryLabel: { fontSize: 12, fontWeight: "700", color: colors.muted },
    summaryAmount: { fontSize: 26, fontWeight: "800", color: colors.primary, marginTop: 2 },
    summaryHint: { fontSize: 12, color: colors.muted, marginTop: 4 },

    summaryIconBox: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    filterRow: { flexDirection: "row", gap: 8 },

    chip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    chipText: { fontSize: 13, fontWeight: "600", color: colors.text },

    emptyCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 28,
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },

    billCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
    invoiceId: { fontSize: 15, fontWeight: "700", color: colors.text },
    dateText: { fontSize: 12, color: colors.muted, marginTop: 2 },
    statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    pillPending: { backgroundColor: "#FEF3C7" },
    pillPaid: { backgroundColor: colors.soft },
    statusPillText: { fontSize: 11, fontWeight: "800" },

    amountRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    smallLabel: { fontSize: 11, color: colors.muted },
    totalVal: { fontSize: 16, fontWeight: "800", color: colors.text },

    payNowPill: {
        backgroundColor: colors.primary,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
    },

    payNowText: { fontSize: 12, fontWeight: "700", color: colors.onPrimary },
    paidMethodText: { fontSize: 12, fontWeight: "600", color: colors.muted },
});