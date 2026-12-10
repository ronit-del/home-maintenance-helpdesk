import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { RequestChatModal } from "@/components/RequestChatModal";
import {
    Body,
    Button,
    Card,
    ErrorText,
    Field,
    Loading,
    Screen,
    StatusBadge,
    Title,
    colors,
    radius,
} from "@/components/ui";
import { errorMessage } from "@/services/api";
import {
    formatAddress,
    formatCurrency,
    type Status,
} from "@/lib/types";
import { requestService } from "@/services";

export default function RequestDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const queryClient = useQueryClient();

    const [reopenOpen, setReopenOpen] = useState(false);
    const [reopenReason, setReopenReason] = useState("");
    const [chatOpen, setChatOpen] = useState(false);

    const { data, isLoading, error } = useQuery({
        queryKey: ["requests", id],
        queryFn: async () => await requestService.getById(id),
    });

    const change = useMutation({
        mutationFn: (status: Status) => requestService.updateStatus(id, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["requests", id] });
            queryClient.invalidateQueries({ queryKey: ["requests"] });
        },
    });

    const reopenMutation = useMutation({
        mutationFn: (reason: string) =>
            requestService.reopen(id, reason),
        onSuccess: (request) => {
            setReopenOpen(false);
            setReopenReason("");
            queryClient.setQueryData(["requests", id], request);
            queryClient.invalidateQueries({ queryKey: ["requests"] });
        },
    });

    if (isLoading) return <Loading />;
    if (!data) {
        return (
            <Screen>
                <ErrorText>{errorMessage(error)}</ErrorText>
            </Screen>
        );
    }

    return (
        <Screen>
            <Title>{data.title}</Title>
            <StatusBadge status={data.status} />
            <Card>
                <Body>{data.description}</Body>
                <Body muted>
                    {data.category.name} · {data.address.city} · {data.priority} priority
                </Body>
                <Body muted>Address: {formatAddress(data.address)}</Body>
                {data.contact_phone && <Body muted>Phone: {data.contact_phone}</Body>}
            </Card>

            {/* Live Chat & In-App Voice Call Trigger */}
            <Pressable
                onPress={() => setChatOpen(true)}
                style={({ pressed }) => [styles.chatCallBtn, pressed && { opacity: 0.88 }]}
            >
                <Icons.MaterialCommunityIcons
                    name="message-text-outline"
                    size={19}
                    color={colors.onPrimary}
                />
                <Text style={styles.chatCallBtnText}>
                    Chat & Call Support / Technician
                </Text>
                <Icons.MaterialCommunityIcons
                    name="phone-outline"
                    size={18}
                    color={colors.onPrimary}
                />
            </Pressable>

            {change.error && <ErrorText>{errorMessage(change.error)}</ErrorText>}
            {reopenMutation.error && (
                <ErrorText>{errorMessage(reopenMutation.error)}</ErrorText>
            )}

            {data.status === "open" && (
                <Button
                    label="Cancel request"
                    variant="danger"
                    loading={change.isPending}
                    onPress={() => change.mutate("cancelled")}
                />
            )}

            {data.status === "resolved" && (
                <>
                    <Button
                        label="Confirm it's fixed"
                        loading={change.isPending}
                        onPress={() => change.mutate("closed")}
                    />
                    <Button
                        label="Not fixed, reopen"
                        variant="secondary"
                        loading={change.isPending}
                        onPress={() => change.mutate("in_progress")}
                    />
                </>
            )}

            {/* Closed Request Actions: Pay/View Invoice & 7-Day Warranty Reopen */}
            {data.status === "closed" && (
                <View style={{ gap: 10, marginTop: 8 }}>
                    {data.bill && (
                        <Button
                            label={
                                data.bill.payment_status === "pending"
                                    ? `Pay Remaining Balance (${formatCurrency(data.bill.balance_due)})`
                                    : `View Paid Invoice (#${data.bill.id})`
                            }
                            onPress={() => router.push(`/(resident)/bills/${data.bill!.id}`)}
                        />
                    )}

                    <Button
                        label="Report an Issue (7-Day Warranty)"
                        variant="soft"
                        onPress={() => {
                            reopenMutation.reset();
                            setReopenOpen(true);
                        }}
                    />
                </View>
            )}

            {/* Live Chat + Call Modal */}
            <RequestChatModal
                visible={chatOpen}
                requestId={data.id}
                requestTitle={data.title}
                recipientName={
                    data.assigned_to_id
                        ? `Assigned Technician (#${data.assigned_to_id})`
                        : "Helpdesk Coordinator"
                }
                recipientId={data.assigned_to_id ?? null}
                onClose={() => setChatOpen(false)}
            />

            {/* 7-Day Warranty Reopen Modal */}
            <Modal
                visible={reopenOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setReopenOpen(false)}
            >
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Report Post-Service Issue</Text>
                        <Text style={styles.modalSub}>
                            Within 7 days of completion, you can reopen this ticket under
                            service warranty at no extra base call-out fee.
                        </Text>

                        <Field
                            label="Describe the issue *"
                            placeholder="e.g. Tap is still dripping slightly after valve replacement"
                            multiline
                            value={reopenReason}
                            onChangeText={setReopenReason}
                        />

                        {reopenMutation.error ? (
                            <ErrorText>{errorMessage(reopenMutation.error)}</ErrorText>
                        ) : null}

                        <View style={styles.modalActions}>
                            <Pressable
                                onPress={() => setReopenOpen(false)}
                                style={styles.cancelBtn}
                            >
                                <Text style={{ fontWeight: "700", color: colors.text }}>
                                    Cancel
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => {
                                    if (reopenReason.trim().length >= 5) {
                                        reopenMutation.mutate(reopenReason.trim());
                                    }
                                }}
                                disabled={
                                    reopenReason.trim().length < 5 || reopenMutation.isPending
                                }
                                style={[
                                    styles.submitBtn,
                                    reopenReason.trim().length < 5 && { opacity: 0.5 },
                                ]}
                            >
                                <Text style={{ fontWeight: "700", color: colors.onPrimary }}>
                                    {reopenMutation.isPending ? "Reopening..." : "Reopen Ticket"}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </Screen>
    );
}

const styles = StyleSheet.create({
    chatCallBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: colors.primary,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 16,
    },

    chatCallBtnText: {
        color: colors.onPrimary,
        fontSize: 14,
        fontWeight: "800",
    },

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
    modalSub: { fontSize: 13, color: colors.muted, lineHeight: 19 },
    modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },

    cancelBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: colors.soft,
        alignItems: "center",
    },

    submitBtn: {
        flex: 1.4,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: colors.primary,
        alignItems: "center",
    },
});
