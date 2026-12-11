import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InAppCallModal } from "@/components/InAppCallModal";
import { colors } from "@/components/ui";
import { useAuth } from "@/services/auth";
import type { RequestMessage } from "@/lib/types";
import { requestService } from "@/services/requestService";
import { useLiveUpdates } from "@/services/useLiveUpdates";

interface Props {
    visible: boolean;
    requestId: number | null;
    requestTitle?: string;
    recipientName?: string;
    recipientId?: number | null;
    onClose: () => void;
}

export function RequestChatModal({
    visible,
    requestId,
    requestTitle,
    recipientName = "Helpdesk Contact",
    recipientId = null,
    onClose,
}: Props) {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState("");
    const listRef = useRef<FlatList<RequestMessage>>(null);
    const [callOpen, setCallOpen] = useState(false);
    const { callAnsweredId, callEndedId } = useLiveUpdates(user?.id);
    const [callType, setCallType] = useState<"audio" | "video" | null>(null);

    const { data: messages = [], isLoading } = useQuery({
        queryKey: ["request-messages", requestId],
        queryFn: () => requestService.messageList(requestId!),
        enabled: visible && Boolean(requestId),
        refetchInterval: visible ? 4000 : false,
    });

    const sendMutation = useMutation({
        mutationFn: (body: string) => requestService.sendMessage(requestId!, body),
        onSuccess: (created) => {
            setDraft("");
            queryClient.setQueryData<RequestMessage[]>(
                ["request-messages", requestId],
                (prev = []) => [...prev, created],
            );
        },
    });

    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
        }
    }, [messages.length]);

    const handleSend = () => {
        const clean = draft.trim();
        if (!clean || !requestId || sendMutation.isPending) return;
        sendMutation.mutate(clean);
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.closeBtn}>
                        <MaterialCommunityIcons name="close" size={20} color={colors.text} />
                    </Pressable>
                    <View style={{ flex: 1, alignItems: "center" }}>
                        <Text style={styles.title} numberOfLines={1}>
                            {requestTitle || `Request #${requestId}`}
                        </Text>
                        <Text style={styles.subtitle}>Live Helpdesk Chat</Text>
                    </View>
                    {/* 4. Replace the empty <View style={{ width: 40 }} /> with the Call button */}
                    <View style={{ flexDirection: "row", gap: 8 }}>
                        <Pressable
                            onPress={() => setCallType("audio")}
                            style={styles.callBtn}
                            accessibilityLabel="Start voice call"
                        >
                            <MaterialCommunityIcons name="phone" size={19} color={colors.onPrimary} />
                        </Pressable>
                        <Pressable
                            onPress={() => setCallType("video")}
                            style={styles.callBtn}
                            accessibilityLabel="Start video call"
                        >
                            <MaterialCommunityIcons name="video" size={20} color={colors.onPrimary} />
                        </Pressable>
                    </View>
                </View>

                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <FlatList
                        ref={listRef}
                        data={messages}
                        keyExtractor={(item) => String(item.id)}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <Text style={styles.emptyText}>
                                {isLoading
                                    ? "Loading conversation..."
                                    : "No messages yet. Message your technician or coordinator."}
                            </Text>
                        }
                        renderItem={({ item }) => {
                            const isMine = item.sender_id === user?.id;
                            return (
                                <View
                                    style={[
                                        styles.msgWrap,
                                        isMine ? styles.msgRight : styles.msgLeft,
                                    ]}
                                >
                                    <Text style={styles.meta}>
                                        {isMine ? "You" : `${item.sender_name} (${item.sender_role})`} ·{" "}
                                        {new Date(item.created_at).toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </Text>
                                    <View
                                        style={[
                                            styles.bubble,
                                            isMine ? styles.bubbleMine : styles.bubbleOther,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.bubbleText,
                                                isMine && { color: colors.onPrimary },
                                            ]}
                                        >
                                            {item.body}
                                        </Text>
                                    </View>
                                </View>
                            );
                        }}
                    />

                    <View style={styles.inputBar}>
                        <TextInput
                            placeholder="Type a message..."
                            placeholderTextColor={colors.muted}
                            value={draft}
                            onChangeText={setDraft}
                            style={styles.input}
                        />
                        <Pressable
                            onPress={handleSend}
                            disabled={!draft.trim() || sendMutation.isPending}
                            style={[
                                styles.sendBtn,
                                (!draft.trim() || sendMutation.isPending) && { opacity: 0.5 },
                            ]}
                        >
                            <MaterialCommunityIcons
                                name="send"
                                size={18}
                                color={colors.onPrimary}
                            />
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>

                <InAppCallModal
                    visible={callType !== null}
                    mode="outgoing"
                    callType={callType ?? "audio"}
                    requestId={requestId}
                    recipientName={recipientName}
                    recipientId={recipientId}
                    callAnsweredId={callAnsweredId}
                    callEndedId={callEndedId}
                    onClose={() => setCallType(null)}
                />
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },

    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: 10,
    },

    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    title: { fontSize: 16, fontWeight: "800", color: colors.text },
    subtitle: { fontSize: 11, color: colors.primary, fontWeight: "600" },
    listContent: { padding: 16, gap: 12, flexGrow: 1 },

    emptyText: {
        textAlign: "center",
        color: colors.muted,
        fontSize: 13,
        marginTop: 40,
    },

    msgWrap: { maxWidth: "82%", gap: 4 },
    msgRight: { alignSelf: "flex-end", alignItems: "flex-end" },
    msgLeft: { alignSelf: "flex-start", alignItems: "flex-start" },
    meta: { fontSize: 10, color: colors.muted },

    bubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
    },

    bubbleMine: {
        backgroundColor: colors.primary,
        borderBottomRightRadius: 4,
    },

    bubbleOther: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderBottomLeftRadius: 4,
    },

    bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },

    inputBar: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 12,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    input: {
        flex: 1,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 999,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 14,
        color: colors.text,
    },

    sendBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },

    callBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },
});