import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CompleteAndBillModal } from "@/components/CompleteAndBillModal";
import { RequestChatModal } from "@/components/RequestChatModal";
import { Button, ErrorText, Field, cardShadow, colors, radius } from "@/components/ui";
import {
    formatAddress,
    formatCurrency,
    type CompleteAndBillPayload,
    type MaintenanceRequest,
} from "@/lib/types";
import { errorMessage, requestService } from "@/services";

type TabFilter = "all" | "pending" | "active" | "done";

export default function TechnicianRequestsScreen() {
    const queryClient = useQueryClient();
    const [tab, setTab] = useState<TabFilter>("all");
    const [declineJobId, setDeclineJobId] = useState<number | null>(null);
    const [declineReason, setDeclineReason] = useState("");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [billingJob, setBillingJob] = useState<MaintenanceRequest | null>(null);
    const [chatJob, setChatJob] = useState<MaintenanceRequest | null>(null);

    // Pure WebSocket + smart cache: no refetchInterval polling
    const { data: jobs = [], isLoading } = useQuery({
        queryKey: ["technician-jobs"],
        queryFn: () => requestService.list(),
    });

    const patchJobInCache = (updated: MaintenanceRequest) => {
        queryClient.setQueryData<MaintenanceRequest[]>(["technician-jobs"], (old = []) =>
            old.map((r) => (r.id === updated.id ? updated : r)),
        );
        queryClient.invalidateQueries({ queryKey: ["requests"] });
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    const acceptMutation = useMutation({
        mutationFn: (id: number) => requestService.acceptJob(id),
        onSuccess: (res) => {
            setErrorMsg(null);
            patchJobInCache(res);
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const declineMutation = useMutation({
        mutationFn: ({ id, reason }: { id: number; reason: string }) =>
            requestService.declineJob(id, reason),
        onSuccess: () => {
            setErrorMsg(null);
            setDeclineJobId(null);
            setDeclineReason("");
            queryClient.invalidateQueries({ queryKey: ["technician-jobs"] });
            queryClient.invalidateQueries({ queryKey: ["requests"] });
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const statusMutation = useMutation({
        mutationFn: ({ id, status }: { id: number; status: "in_progress" | "resolved" }) =>
            requestService.updateStatus(id, status),
        onSuccess: (res) => {
            setErrorMsg(null);
            patchJobInCache(res);
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const completeAndBillMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: CompleteAndBillPayload }) =>
            requestService.completeAndBill(id, payload),
        onSuccess: (request) => {
            setErrorMsg(null);
            setBillingJob(null);
            patchJobInCache(request);
        },
        onError: (err) => setErrorMsg(errorMessage(err)),
    });

    const filteredJobs = jobs.filter((job) => {
        if (tab === "pending") {
            return (job.status === "assigned" || job.status === "reopened") && !job.accepted_at;
        }
        if (tab === "active") {
            return (
                ((job.status === "assigned" || job.status === "reopened") &&
                    Boolean(job.accepted_at)) ||
                job.status === "in_progress"
            );
        }
        if (tab === "done") return job.status === "resolved" || job.status === "closed";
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
                    <Text style={styles.headerTitle}>Assigned Requests</Text>
                </View>

                {/* Filter Pills */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ flexGrow: 0, flexShrink: 0 }}
                    contentContainerStyle={styles.filterRow}
                >
                    {[
                        { key: "all", label: `All (${jobs.length})` },
                        { key: "pending", label: "New Offers" },
                        { key: "active", label: "Active" },
                        { key: "done", label: "Completed" },
                    ].map((pill) => {
                        const active = tab === pill.key;
                        return (
                            <Pressable
                                key={pill.key}
                                onPress={() => setTab(pill.key as TabFilter)}
                                style={[
                                    styles.chip,
                                    active && { backgroundColor: colors.primary, borderColor: colors.primary },
                                ]}
                            >
                                <Text
                                    numberOfLines={1}
                                    style={[styles.chipText, active && { color: colors.onPrimary }]}
                                >
                                    {pill.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                    {errorMsg ? <ErrorText>{errorMsg}</ErrorText> : null}

                    {isLoading ? (
                        <Text style={{ color: colors.muted }}>Loading requests...</Text>
                    ) : filteredJobs.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Text style={{ color: colors.muted }}>No requests in this category.</Text>
                        </View>
                    ) : (
                        filteredJobs.map((job) => {
                            const needsDecision =
                                (job.status === "assigned" || job.status === "reopened") &&
                                !job.accepted_at;
                            const canStart =
                                (job.status === "assigned" || job.status === "reopened") &&
                                Boolean(job.accepted_at);
                            const isReopened = job.status === "reopened";

                            return (
                                <View key={job.id} style={styles.card}>
                                    <View style={styles.cardHeader}>
                                        <Text style={styles.cardTitle}>
                                            #{job.id} · {job.title}
                                        </Text>
                                        <View
                                            style={[
                                                styles.statusBadge,
                                                isReopened && { backgroundColor: "#FEF3C7" },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.statusText,
                                                    isReopened && { color: "#B45309" },
                                                ]}
                                            >
                                                {isReopened
                                                    ? "WARRANTY REOPEN"
                                                    : needsDecision
                                                        ? "NEW OFFER"
                                                        : job.status.replace("_", " ").toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>

                                    <Text style={styles.cardDesc}>{job.description}</Text>

                                    {isReopened && job.reopen_reason && (
                                        <View style={styles.reopenBox}>
                                            <Text style={styles.reopenText}>
                                                Warranty Note: {job.reopen_reason}
                                            </Text>
                                        </View>
                                    )}

                                    <View style={styles.metaRow}>
                                        <Icons.MaterialCommunityIcons name="map-marker" size={16} color={colors.primary} />
                                        <Text style={styles.metaText}>{formatAddress(job.address)}</Text>
                                    </View>

                                    {job.contact_phone && (
                                        <View style={styles.metaRow}>
                                            <Icons.MaterialCommunityIcons name="phone" size={16} color={colors.primary} />
                                            <Text style={styles.metaText}>{job.contact_phone}</Text>
                                        </View>
                                    )}

                                    <View style={styles.priceRow}>
                                        <Text style={styles.priorityText}>
                                            Priority: {job.priority.toUpperCase()}
                                        </Text>
                                        <Text style={styles.priceText}>
                                            {formatCurrency(
                                                job.bill ? job.bill.final_total : job.estimated_total,
                                            )}
                                        </Text>
                                    </View>

                                    {/* Chat & Call Resident Button */}
                                    <Pressable
                                        onPress={() => setChatJob(job)}
                                        style={({ pressed }) => [
                                            styles.chatCallBtn,
                                            pressed && { opacity: 0.85 },
                                        ]}
                                    >
                                        <Icons.MaterialCommunityIcons
                                            name="chat-processing-outline"
                                            size={17}
                                            color={colors.primary}
                                        />
                                        <Text style={styles.chatCallText}>
                                            Chat & Call Resident
                                        </Text>
                                        <Icons.MaterialCommunityIcons
                                            name="phone-outline"
                                            size={16}
                                            color={colors.primary}
                                        />
                                    </Pressable>

                                    {/* Invoice Status Badge for Closed Jobs */}
                                    {job.status === "closed" && job.bill && (
                                        <View style={styles.billSummaryRow}>
                                            <Text style={styles.billSummaryLabel}>
                                                Invoice #{job.bill.id}
                                            </Text>
                                            <View
                                                style={[
                                                    styles.payBadge,
                                                    job.bill.payment_status === "paid"
                                                        ? styles.payBadgePaid
                                                        : styles.payBadgePending,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.payBadgeText,
                                                        {
                                                            color:
                                                                job.bill.payment_status === "paid"
                                                                    ? colors.primary
                                                                    : "#B45309",
                                                        },
                                                    ]}
                                                >
                                                    {job.bill.payment_status === "paid"
                                                        ? `PAID (${(job.bill.payment_method || "online").replace(/_/g, " ").toUpperCase()})`
                                                        : `DUE: ${formatCurrency(job.bill.balance_due)}`}
                                                </Text>
                                            </View>
                                        </View>
                                    )}

                                    {/* Accept / Decline Buttons */}
                                    {needsDecision && (
                                        <View style={styles.actionRow}>
                                            <Pressable
                                                onPress={() => {
                                                    setDeclineJobId(job.id);
                                                    setDeclineReason("");
                                                }}
                                                style={styles.declineBtn}
                                            >
                                                <Text style={styles.declineBtnText}>Decline</Text>
                                            </Pressable>

                                            <Pressable
                                                onPress={() => acceptMutation.mutate(job.id)}
                                                disabled={acceptMutation.isPending}
                                                style={styles.acceptBtn}
                                            >
                                                <Text style={styles.acceptBtnText}>Accept Request</Text>
                                            </Pressable>
                                        </View>
                                    )}

                                    {/* Work Progress Buttons */}
                                    {canStart && (
                                        <Button
                                            label="Start Work"
                                            onPress={() => statusMutation.mutate({ id: job.id, status: "in_progress" })}
                                            loading={statusMutation.isPending}
                                        />
                                    )}

                                    {job.status === "in_progress" && (
                                        <Button
                                            label="Complete & Generate Bill"
                                            onPress={() => {
                                                completeAndBillMutation.reset();
                                                setBillingJob(job);
                                            }}
                                        />
                                    )}
                                </View>
                            );
                        })
                    )}
                </ScrollView>
            </SafeAreaView>

            {/* Live Chat + Voice Call Modal */}
            <RequestChatModal
                visible={chatJob !== null}
                requestId={chatJob?.id ?? null}
                requestTitle={chatJob?.title}
                recipientName="Resident"
                recipientId={chatJob?.created_by_id ?? null}
                onClose={() => setChatJob(null)}
            />

            {/* Decline Reason Modal */}
            <Modal
                visible={declineJobId !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setDeclineJobId(null)}
            >
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Decline Request #{declineJobId}</Text>
                        <Text style={{ fontSize: 13, color: colors.muted }}>
                            Please provide a reason so the system can reassign another technician.
                        </Text>

                        <Field
                            label="Reason"
                            placeholder="e.g. Currently occupied on another urgent repair"
                            multiline
                            value={declineReason}
                            onChangeText={setDeclineReason}
                        />

                        <View style={styles.actionRow}>
                            <Pressable onPress={() => setDeclineJobId(null)} style={styles.cancelModalBtn}>
                                <Text style={{ fontWeight: "700", color: colors.text }}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    if (declineJobId && declineReason.trim().length >= 3) {
                                        declineMutation.mutate({
                                            id: declineJobId,
                                            reason: declineReason.trim(),
                                        });
                                    }
                                }}
                                disabled={declineReason.trim().length < 3 || declineMutation.isPending}
                                style={[
                                    styles.confirmDeclineBtn,
                                    declineReason.trim().length < 3 && { opacity: 0.5 },
                                ]}
                            >
                                <Text style={{ fontWeight: "700", color: "#FFF" }}>Confirm Decline</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Complete & Generate Bill Modal */}
            <CompleteAndBillModal
                visible={billingJob !== null}
                job={billingJob}
                loading={completeAndBillMutation.isPending}
                error={
                    completeAndBillMutation.error
                        ? errorMessage(completeAndBillMutation.error)
                        : null
                }
                onClose={() => setBillingJob(null)}
                onSubmit={(payload) => {
                    if (billingJob) {
                        completeAndBillMutation.mutate({ id: billingJob.id, payload });
                    }
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    topGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 240 },
    header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 },
    headerTitle: { fontSize: 22, fontWeight: "800", color: colors.text },

    filterRow: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        gap: 8,
        flexDirection: "row",
        alignItems: "center",
    },

    chip: {
        flexShrink: 0,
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

    chipText: { flexShrink: 0, fontSize: 13, fontWeight: "600", color: colors.text },
    listContent: { padding: 20, paddingTop: 6, paddingBottom: 110, gap: 14 },

    emptyBox: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 24,
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.border,
    },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
    cardTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },

    statusBadge: {
        backgroundColor: colors.soft,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },

    statusText: { fontSize: 11, fontWeight: "700", color: colors.primary },
    cardDesc: { fontSize: 13, color: colors.muted, lineHeight: 19 },

    reopenBox: {
        backgroundColor: "#FFFBEB",
        padding: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#FDE68A",
    },

    reopenText: { fontSize: 12, fontWeight: "600", color: "#92400E" },
    metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    metaText: { flex: 1, fontSize: 13, color: colors.text },

    priceRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    priorityText: { fontSize: 12, fontWeight: "700", color: colors.muted },
    priceText: { fontSize: 16, fontWeight: "800", color: colors.primary },

    chatCallBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.soft,
        paddingVertical: 11,
        borderRadius: 999,
    },

    chatCallText: {
        fontSize: 13,
        fontWeight: "700",
        color: colors.primary,
    },

    billSummaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
    },

    billSummaryLabel: { fontSize: 12, fontWeight: "700", color: colors.text },
    payBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
    payBadgePaid: { backgroundColor: colors.soft },
    payBadgePending: { backgroundColor: "#FEF3C7" },
    payBadgeText: { fontSize: 11, fontWeight: "800" },
    actionRow: { flexDirection: "row", gap: 10, marginTop: 4 },

    declineBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: "#FEE2E2",
        alignItems: "center",
    },

    declineBtnText: { fontSize: 13, fontWeight: "700", color: colors.danger },

    acceptBtn: {
        flex: 1.4,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: colors.primary,
        alignItems: "center",
    },

    acceptBtnText: { fontSize: 13, fontWeight: "700", color: colors.onPrimary },

    modalBackdrop: {
        flex: 1,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        justifyContent: "center",
        padding: 20,
    },

    modalCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 20,
        gap: 14,
    },

    modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text },

    cancelModalBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: colors.soft,
        alignItems: "center",
    },

    confirmDeclineBtn: {
        flex: 1.3,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: colors.danger,
        alignItems: "center",
    },
});