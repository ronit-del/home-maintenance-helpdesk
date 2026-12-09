import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ErrorText, Field, cardShadow, colors, radius } from "@/components/ui";
import { formatCurrency, type PaymentMethod } from "@/lib/types";
import { errorMessage } from "@/services";
import { billService } from "@/services/billService";

export default function BillDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const billId = Number(id);
    const router = useRouter();
    const queryClient = useQueryClient();

    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("upi_app");
    const [utrRef, setUtrRef] = useState("");
    const [customAmount, setCustomAmount] = useState("");
    const [payFull, setPayFull] = useState(true);
    const [justPaid, setJustPaid] = useState(false);

    const { data: bill, isLoading } = useQuery({
        queryKey: ["bill", billId],
        queryFn: () => billService.getById(billId),
        enabled: Number.isFinite(billId),
    });

    useEffect(() => {
        if (bill) {
            setCustomAmount(String(Number(bill.balance_due).toFixed(2)));
        }
    }, [bill?.balance_due]);

    const payMutation = useMutation({
        mutationFn: () => {
            const amountToPay = payFull
                ? undefined
                : Math.max(1, parseFloat(customAmount) || Number(bill?.balance_due ?? 0));
            return billService.payOnline(billId, {
                payment_method: selectedMethod,
                transaction_ref: utrRef.trim() || undefined,
                amount_paid: amountToPay,
            });
        },
        onSuccess: (updatedBill) => {
            setJustPaid(true);
            setUtrRef("");
            queryClient.setQueryData(["bill", billId], updatedBill);
            queryClient.invalidateQueries({ queryKey: ["bills"] });
            queryClient.invalidateQueries({ queryKey: ["requests"] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });

    const isUnpaidOrPartial =
        bill?.payment_status === "pending" || bill?.payment_status === "partial";

    const handleLaunchUpiApp = async () => {
        if (!bill?.upi_uri) return;
        const supported = await Linking.canOpenURL(bill.upi_uri);
        if (supported) {
            await Linking.openURL(bill.upi_uri);
        } else {
            Alert.alert(
                "UPI App Not Detected",
                "Scan the QR code below using GPay, PhonePe, or Paytm, or copy the UPI ID.",
            );
        }
    };

    const handleCopyUpi = async () => {
        if (!bill?.upi_id) return;
        await Clipboard.setStringAsync(bill.upi_id);
        Alert.alert("Copied", `UPI ID (${bill.upi_id}) copied to clipboard.`);
    };

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <View style={styles.topBar}>
                    <Pressable onPress={() => router.back()} style={styles.roundBtn}>
                        <Icons.MaterialCommunityIcons name="arrow-left" size={20} color={colors.text} />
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
                                    <Icons.MaterialCommunityIcons
                                        name="check-circle"
                                        size={22}
                                        color={colors.primary}
                                    />
                                    <Text style={styles.successText}>
                                        Payment recorded! Technician and manager have been notified.
                                    </Text>
                                </View>
                            )}

                            {/* Hero Status & Balance */}
                            <View style={styles.heroCard}>
                                <View
                                    style={[
                                        styles.badge,
                                        isUnpaidOrPartial ? styles.badgePending : styles.badgePaid,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            {
                                                color: isUnpaidOrPartial
                                                    ? "#B45309"
                                                    : colors.primary,
                                            },
                                        ]}
                                    >
                                        {bill.payment_status === "partial"
                                            ? "PARTIALLY PAID · BALANCE DUE"
                                            : isUnpaidOrPartial
                                                ? "REMAINING BALANCE DUE"
                                                : "INVOICE PAID"}
                                    </Text>
                                </View>

                                <Text style={styles.heroAmount}>
                                    {formatCurrency(
                                        isUnpaidOrPartial ? bill.balance_due : bill.final_total,
                                    )}
                                </Text>

                                <Text style={styles.heroSub}>
                                    Request #{bill.request_id} ·{" "}
                                    {new Date(bill.created_at).toLocaleDateString()}
                                </Text>
                            </View>

                            {/* Work Summary */}
                            {bill.work_notes && (
                                <View style={styles.card}>
                                    <Text style={styles.sectionTitle}>Technician Work Summary</Text>
                                    <Text style={styles.notesText}>{bill.work_notes}</Text>
                                </View>
                            )}

                            {/* Itemized Charges */}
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
                                            On-Site Parts & Extra Labor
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
                                            Paid So Far
                                        </Text>
                                        <Text style={[styles.lineVal, { color: colors.primary }]}>
                                            -{formatCurrency(bill.already_paid)}
                                        </Text>
                                    </View>
                                )}

                                <View style={styles.balanceStrip}>
                                    <Text style={styles.balanceLabel}>Remaining Balance</Text>
                                    <Text style={styles.balanceVal}>
                                        {formatCurrency(bill.balance_due)}
                                    </Text>
                                </View>
                            </View>

                            {/* Payment Gateway / UPI / QR Section */}
                            {isUnpaidOrPartial ? (
                                <View style={styles.card}>
                                    <Text style={styles.sectionTitle}>Choose Payment Mode</Text>

                                    {/* Full vs Partial Toggle */}
                                    <View style={styles.toggleRow}>
                                        <Pressable
                                            onPress={() => setPayFull(true)}
                                            style={[
                                                styles.togglePill,
                                                payFull && styles.togglePillActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.toggleText,
                                                    payFull && { color: colors.onPrimary },
                                                ]}
                                            >
                                                Pay Full ({formatCurrency(bill.balance_due)})
                                            </Text>
                                        </Pressable>
                                        <Pressable
                                            onPress={() => setPayFull(false)}
                                            style={[
                                                styles.togglePill,
                                                !payFull && styles.togglePillActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.toggleText,
                                                    !payFull && { color: colors.onPrimary },
                                                ]}
                                            >
                                                Custom / Partial
                                            </Text>
                                        </Pressable>
                                    </View>

                                    {!payFull && (
                                        <Field
                                            label="Amount to Pay Now (₹)"
                                            keyboardType="decimal-pad"
                                            value={customAmount}
                                            onChangeText={setCustomAmount}
                                        />
                                    )}

                                    {/* Payment Method Tabs */}
                                    <View style={styles.methodGrid}>
                                        {[
                                            { key: "upi_app", label: "UPI App", icon: "cellphone-check" },
                                            { key: "qr_code", label: "Scan QR", icon: "qrcode-scan" },
                                            { key: "online", label: "Card / Net", icon: "credit-card-outline" },
                                        ].map((m) => {
                                            const active = selectedMethod === m.key;
                                            return (
                                                <Pressable
                                                    key={m.key}
                                                    onPress={() =>
                                                        setSelectedMethod(m.key as PaymentMethod)
                                                    }
                                                    style={[
                                                        styles.methodCard,
                                                        active && styles.methodCardActive,
                                                    ]}
                                                >
                                                    <Icons.MaterialCommunityIcons
                                                        name={m.icon as any}
                                                        size={22}
                                                        color={active ? colors.primary : colors.muted}
                                                    />
                                                    <Text
                                                        style={[
                                                            styles.methodCardText,
                                                            active && { color: colors.primary },
                                                        ]}
                                                    >
                                                        {m.label}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>

                                    {/* UPI App Deep-Link Box */}
                                    {selectedMethod === "upi_app" && (
                                        <View style={styles.gatewayBox}>
                                            <View style={styles.upiIdRow}>
                                                <Text style={styles.upiLabel}>
                                                    UPI ID: {bill.upi_id || "helpdesk@upi"}
                                                </Text>
                                                <Pressable onPress={handleCopyUpi}>
                                                    <Text style={styles.copyLink}>Copy</Text>
                                                </Pressable>
                                            </View>
                                            <Button
                                                label="Open GPay / PhonePe / Paytm"
                                                variant="soft"
                                                onPress={handleLaunchUpiApp}
                                            />
                                        </View>
                                    )}

                                    {/* Dynamic QR Code Box */}
                                    {selectedMethod === "qr_code" && (
                                        <View style={[styles.gatewayBox, { alignItems: "center" }]}>
                                            <Text style={styles.qrHint}>
                                                Scan with any UPI app to pay{" "}
                                                {formatCurrency(
                                                    payFull ? bill.balance_due : customAmount,
                                                )}
                                            </Text>
                                            <View style={styles.qrFrame}>
                                                <QRCode value={bill.upi_uri} size={180} />
                                            </View>
                                            <Text style={styles.upiLabel}>
                                                {bill.upi_id || "helpdesk@upi"}
                                            </Text>
                                        </View>
                                    )}

                                    <Field
                                        label="Transaction / UTR Reference ID"
                                        placeholder="Enter 12-digit UPI UTR or Payment Ref"
                                        value={utrRef}
                                        onChangeText={setUtrRef}
                                    />

                                    {payMutation.error ? (
                                        <ErrorText>{errorMessage(payMutation.error)}</ErrorText>
                                    ) : null}

                                    <Button
                                        label={`Confirm Payment (${formatCurrency(
                                            payFull ? bill.balance_due : customAmount,
                                        )})`}
                                        onPress={() => payMutation.mutate()}
                                        loading={payMutation.isPending}
                                    />
                                </View>
                            ) : (
                                <View style={styles.receiptCard}>
                                    <Icons.MaterialCommunityIcons
                                        name="shield-check"
                                        size={22}
                                        color={colors.primary}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.receiptTitle}>
                                            Settled via{" "}
                                            {(bill.payment_method || "online")
                                                .replace(/_/g, " ")
                                                .toUpperCase()}
                                        </Text>
                                        {bill.transaction_ref && (
                                            <Text style={styles.receiptSub}>
                                                Ref / UTR: {bill.transaction_ref}
                                            </Text>
                                        )}
                                        {bill.paid_at && (
                                            <Text style={styles.receiptSub}>
                                                {new Date(bill.paid_at).toLocaleString()}
                                            </Text>
                                        )}
                                    </View>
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
        gap: 12,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
    subGroupTitle: { fontSize: 12, fontWeight: "700", color: colors.muted, marginTop: 4 },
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
    },

    balanceLabel: { fontSize: 14, fontWeight: "700", color: colors.primary },
    balanceVal: { fontSize: 18, fontWeight: "800", color: colors.primary },
    toggleRow: { flexDirection: "row", gap: 8 },

    togglePill: {
        flex: 1,
        paddingVertical: 9,
        borderRadius: 999,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: "center",
    },

    togglePillActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },

    toggleText: { fontSize: 12, fontWeight: "700", color: colors.text },
    methodGrid: { flexDirection: "row", gap: 8 },

    methodCard: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        alignItems: "center",
        gap: 4,
    },

    methodCardActive: {
        borderColor: colors.primary,
        backgroundColor: "#F0FDF9",
    },

    methodCardText: { fontSize: 12, fontWeight: "700", color: colors.text },

    gatewayBox: {
        backgroundColor: colors.background,
        borderRadius: 14,
        padding: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.border,
    },

    upiIdRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    upiLabel: { fontSize: 13, fontWeight: "700", color: colors.text },
    copyLink: { fontSize: 13, fontWeight: "700", color: colors.primary },
    qrHint: { fontSize: 12, fontWeight: "600", color: colors.muted, textAlign: "center" },

    qrFrame: {
        padding: 12,
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },

    receiptCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.soft,
        padding: 16,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
    },

    receiptTitle: { fontSize: 14, fontWeight: "700", color: colors.primary },
    receiptSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
});