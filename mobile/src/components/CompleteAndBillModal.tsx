import * as Icons from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, ErrorText, Field, cardShadow, colors, radius } from "@/components/ui";
import {
    formatCurrency,
    type CompleteAndBillPayload,
    type ExtraChargeItem,
    type MaintenanceRequest,
    type PaymentMethod,
} from "@/lib/types";

interface Props {
    visible: boolean;
    job: MaintenanceRequest | null;
    loading?: boolean;
    error?: string | null;
    onClose: () => void;
    onSubmit: (payload: CompleteAndBillPayload) => void;
}

export function CompleteAndBillModal({
    visible,
    job,
    loading = false,
    error = null,
    onClose,
    onSubmit,
}: Props) {
    const [extraItems, setExtraItems] = useState<ExtraChargeItem[]>([]);
    const [newItemName, setNewItemName] = useState("");
    const [newItemAmount, setNewItemAmount] = useState("");
    const [workNotes, setWorkNotes] = useState("");
    const [collectedOnSite, setCollectedOnSite] = useState(false);
    const [onSiteMethod, setOnSiteMethod] = useState<PaymentMethod>("cash_on_site");
    const [upiId, setUpiId] = useState("helpdesk@upi");
    const [transactionRef, setTransactionRef] = useState("");

    useEffect(() => {
        if (visible) {
            setExtraItems([]);
            setNewItemName("");
            setNewItemAmount("");
            setWorkNotes("");
            setCollectedOnSite(false);
            setOnSiteMethod("cash_on_site");
            setTransactionRef("");
        }
    }, [visible, job?.id]);

    const baseAmount = Number(job?.estimated_total ?? 0);
    const alreadyPaid = Number(job?.advance_paid ?? 0);

    const extraTotal = useMemo(
        () => extraItems.reduce((sum, item) => sum + Number(item.amount || 0), 0),
        [extraItems],
    );

    const finalTotal = baseAmount + extraTotal;
    const balanceDue = Math.max(0, finalTotal - alreadyPaid);

    const dynamicUpiUri = useMemo(() => {
        const cleanVpa = (upiId || "helpdesk@upi").trim();
        const note = encodeURIComponent(`Helpdesk Req #${job?.id ?? ""}`);
        return `upi://pay?pa=${cleanVpa}&pn=Home%20Helpdesk&am=${balanceDue.toFixed(2)}&cu=INR&tn=${note}`;
    }, [upiId, job?.id, balanceDue]);

    const handleAddExtraItem = () => {
        const cleanName = newItemName.trim();
        const parsedAmount = parseFloat(newItemAmount);
        if (!cleanName || Number.isNaN(parsedAmount) || parsedAmount <= 0) return;

        setExtraItems((prev) => [
            ...prev,
            { name: cleanName, amount: Number(parsedAmount.toFixed(2)) },
        ]);
        setNewItemName("");
        setNewItemAmount("");
    };

    const handleRemoveExtraItem = (index: number) => {
        setExtraItems((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleConfirmBill = () => {
        onSubmit({
            extra_items: extraItems,
            work_notes: workNotes.trim() || null,
            collected_on_site: balanceDue > 0 ? collectedOnSite : true,
            payment_method:
                balanceDue === 0
                    ? "online"
                    : collectedOnSite
                        ? onSiteMethod
                        : null,
            upi_id: upiId.trim() || null,
            transaction_ref: collectedOnSite ? transactionRef.trim() || null : null,
        });
    };

    if (!job) return null;

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.closeBtn}>
                        <Icons.MaterialCommunityIcons name="close" size={20} color={colors.text} />
                    </Pressable>
                    <View style={{ alignItems: "center" }}>
                        <Text style={styles.headerTitle}>Close Job & Generate Bill</Text>
                        <Text style={styles.headerSub}>Request #{job.id}</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.summaryBanner}>
                        <Text style={styles.jobTitle}>{job.title}</Text>
                        <Text style={styles.jobCategory}>
                            {job.category?.name}
                            {job.subcategory ? ` · ${job.subcategory.name}` : ""}
                        </Text>
                    </View>

                    {/* On-Site Spare Parts & Extra Charges */}
                    <View style={styles.card}>
                        <Text style={styles.sectionTitle}>On-Site Parts & Extra Charges</Text>
                        <Text style={styles.sectionHint}>
                            Add replacement parts or extra labor used during this visit.
                        </Text>

                        {extraItems.map((item, idx) => (
                            <View key={`${item.name}-${idx}`} style={styles.extraRow}>
                                <Text style={styles.extraName} numberOfLines={1}>
                                    {item.name}
                                </Text>
                                <Text style={styles.extraPrice}>
                                    +{formatCurrency(item.amount)}
                                </Text>
                                <Pressable
                                    onPress={() => handleRemoveExtraItem(idx)}
                                    style={styles.removeChip}
                                >
                                    <Icons.MaterialCommunityIcons
                                        name="close"
                                        size={14}
                                        color={colors.danger}
                                    />
                                </Pressable>
                            </View>
                        ))}

                        <View style={styles.addRow}>
                            <TextInput
                                placeholder="Part or service name"
                                placeholderTextColor={colors.muted}
                                value={newItemName}
                                onChangeText={setNewItemName}
                                style={[styles.inlineInput, { flex: 1.6 }]}
                            />
                            <TextInput
                                placeholder="Amount"
                                placeholderTextColor={colors.muted}
                                keyboardType="decimal-pad"
                                value={newItemAmount}
                                onChangeText={setNewItemAmount}
                                style={[styles.inlineInput, { flex: 0.9 }]}
                            />
                            <Pressable onPress={handleAddExtraItem} style={styles.addItemBtn}>
                                <Icons.MaterialCommunityIcons
                                    name="plus"
                                    size={20}
                                    color={colors.onPrimary}
                                />
                            </Pressable>
                        </View>
                    </View>

                    {/* Technician Completion Notes */}
                    <View style={styles.card}>
                        <Field
                            label="Work Summary & Notes"
                            placeholder="Describe completed work, replaced parts, or care tips..."
                            multiline
                            value={workNotes}
                            onChangeText={setWorkNotes}
                        />
                    </View>

                    {/* Invoice Calculation Breakdown */}
                    <View style={styles.card}>
                        <Text style={styles.sectionTitle}>Invoice Breakdown</Text>

                        <View style={styles.billLine}>
                            <Text style={styles.billLabel}>Booked Service Estimate</Text>
                            <Text style={styles.billVal}>{formatCurrency(baseAmount)}</Text>
                        </View>

                        <View style={styles.billLine}>
                            <Text style={styles.billLabel}>On-Site Extras ({extraItems.length})</Text>
                            <Text style={styles.billVal}>+{formatCurrency(extraTotal)}</Text>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.billLine}>
                            <Text style={styles.totalLabel}>Final Bill Total</Text>
                            <Text style={styles.totalVal}>{formatCurrency(finalTotal)}</Text>
                        </View>

                        {alreadyPaid > 0 && (
                            <View style={styles.billLine}>
                                <Text style={[styles.billLabel, { color: colors.primary }]}>
                                    Already Paid Online
                                </Text>
                                <Text style={[styles.billVal, { color: colors.primary }]}>
                                    -{formatCurrency(alreadyPaid)}
                                </Text>
                            </View>
                        )}

                        <View style={styles.balanceBox}>
                            <Text style={styles.balanceLabel}>Remaining Balance Due</Text>
                            <Text style={styles.balanceVal}>{formatCurrency(balanceDue)}</Text>
                        </View>
                    </View>

                    {/* Payment Collection Mode */}
                    {balanceDue > 0 ? (
                        <View style={styles.card}>
                            <Text style={styles.sectionTitle}>Payment Collection Method</Text>

                            <Pressable
                                onPress={() => setCollectedOnSite(false)}
                                style={[
                                    styles.radioOption,
                                    !collectedOnSite && styles.radioOptionActive,
                                ]}
                            >
                                <Icons.MaterialCommunityIcons
                                    name={!collectedOnSite ? "radiobox-marked" : "radiobox-blank"}
                                    size={20}
                                    color={!collectedOnSite ? colors.primary : colors.muted}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.radioTitle}>
                                        Send Invoice to Resident App (UPI / QR / Online)
                                    </Text>
                                    <Text style={styles.radioSub}>
                                        Resident pays {formatCurrency(balanceDue)} in their app
                                    </Text>
                                </View>
                            </Pressable>

                            <Pressable
                                onPress={() => setCollectedOnSite(true)}
                                style={[
                                    styles.radioOption,
                                    collectedOnSite && styles.radioOptionActive,
                                ]}
                            >
                                <Icons.MaterialCommunityIcons
                                    name={collectedOnSite ? "radiobox-marked" : "radiobox-blank"}
                                    size={20}
                                    color={collectedOnSite ? colors.primary : colors.muted}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.radioTitle}>
                                        Collected Directly On-Site
                                    </Text>
                                    <Text style={styles.radioSub}>
                                        Accept Cash or scan QR code right now
                                    </Text>
                                </View>
                            </Pressable>

                            {collectedOnSite && (
                                <View style={{ gap: 12, marginTop: 4 }}>
                                    <View style={styles.methodRow}>
                                        {[
                                            { key: "cash_on_site", label: "Cash Received" },
                                            { key: "upi_on_site", label: "UPI / Scan QR" },
                                        ].map((m) => {
                                            const selected = onSiteMethod === m.key;
                                            return (
                                                <Pressable
                                                    key={m.key}
                                                    onPress={() => setOnSiteMethod(m.key as PaymentMethod)}
                                                    style={[
                                                        styles.methodPill,
                                                        selected && {
                                                            backgroundColor: colors.primary,
                                                            borderColor: colors.primary,
                                                        },
                                                    ]}
                                                >
                                                    <Text
                                                        style={{
                                                            fontSize: 12,
                                                            fontWeight: "700",
                                                            color: selected
                                                                ? colors.onPrimary
                                                                : colors.text,
                                                        }}
                                                    >
                                                        {m.label}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>

                                    {onSiteMethod === "upi_on_site" && (
                                        <View style={styles.qrBox}>
                                            <Text style={styles.qrTitle}>
                                                Show QR to Resident ({formatCurrency(balanceDue)})
                                            </Text>
                                            <View style={styles.qrWrapper}>
                                                <QRCode value={dynamicUpiUri} size={160} />
                                            </View>
                                            <Field
                                                label="Payee UPI ID"
                                                placeholder="yourname@upi"
                                                autoCapitalize="none"
                                                value={upiId}
                                                onChangeText={setUpiId}
                                            />
                                            <Field
                                                label="UPI Transaction / UTR Ref (Optional)"
                                                placeholder="e.g. 434512987654"
                                                value={transactionRef}
                                                onChangeText={setTransactionRef}
                                            />
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.settledNote}>
                            <Icons.MaterialCommunityIcons
                                name="check-circle"
                                size={20}
                                color={colors.primary}
                            />
                            <Text style={{ flex: 1, fontSize: 13, color: colors.text }}>
                                Full amount was already paid online. Closing will mark this
                                invoice as paid automatically.
                            </Text>
                        </View>
                    )}

                    {error ? <ErrorText>{error}</ErrorText> : null}

                    <Button
                        label={
                            balanceDue > 0 && !collectedOnSite
                                ? `Close Job & Send Bill (${formatCurrency(balanceDue)})`
                                : "Close Job & Finalize Bill"
                        }
                        onPress={handleConfirmBill}
                        loading={loading}
                    />
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },

    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    headerTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
    headerSub: { fontSize: 12, color: colors.muted },
    scrollContent: { padding: 20, gap: 14, paddingBottom: 48 },

    summaryBanner: {
        backgroundColor: colors.soft,
        borderRadius: radius.card,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.border,
    },

    jobTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
    jobCategory: { fontSize: 13, color: colors.primary, fontWeight: "600", marginTop: 2 },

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
    sectionHint: { fontSize: 12, color: colors.muted },

    extraRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
    },

    extraName: { flex: 1, fontSize: 13, fontWeight: "600", color: colors.text },
    extraPrice: { fontSize: 13, fontWeight: "700", color: colors.primary },

    removeChip: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "#FEE2E2",
        alignItems: "center",
        justifyContent: "center",
    },

    addRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },

    inlineInput: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 13,
        color: colors.text,
    },

    addItemBtn: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },

    billLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    billLabel: { fontSize: 13, color: colors.muted },
    billVal: { fontSize: 14, fontWeight: "600", color: colors.text },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
    totalLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
    totalVal: { fontSize: 16, fontWeight: "800", color: colors.text },

    balanceBox: {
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

    radioOption: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },

    radioOptionActive: {
        borderColor: colors.primary,
        backgroundColor: "#F0FDF9",
    },

    radioTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
    radioSub: { fontSize: 12, color: colors.muted, marginTop: 1 },
    methodRow: { flexDirection: "row", gap: 8 },

    methodPill: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        alignItems: "center",
    },

    qrBox: {
        backgroundColor: colors.background,
        borderRadius: 14,
        padding: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.border,
    },

    qrTitle: {
        fontSize: 13,
        fontWeight: "700",
        color: colors.primary,
        textAlign: "center",
    },

    qrWrapper: {
        alignSelf: "center",
        padding: 12,
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },

    settledNote: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: colors.soft,
        padding: 14,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
    },
});