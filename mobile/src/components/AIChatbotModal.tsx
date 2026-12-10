import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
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

import { colors } from "@/components/ui";
import { aiChatService, type AIChatMessage } from "@/services/aiChatService";

interface Props {
    visible: boolean;
    onClose: () => void;
}

const QUICK_PROMPTS = [
    "Where is my technician?",
    "Check my pending bills",
    "Kitchen tap is leaking urgently",
];

export function AIChatbotModal({ visible, onClose }: Props) {
    const queryClient = useQueryClient();
    const router = useRouter();
    const [prompt, setPrompt] = useState("");
    const listRef = useRef<FlatList<AIChatMessage>>(null);

    const { data: history = [], isLoading } = useQuery({
        queryKey: ["ai-chat-history"],
        queryFn: () => aiChatService.list(),
        enabled: visible,
    });

    const sendMutation = useMutation({
        mutationFn: (text: string) => aiChatService.send(text),
        onSuccess: (newMessages) => {
            setPrompt("");
            queryClient.setQueryData<AIChatMessage[]>(
                ["ai-chat-history"],
                (prev = []) => [...prev, ...newMessages],
            );
        },
    });

    const clearMutation = useMutation({
        mutationFn: () => aiChatService.clear(),
        onSuccess: () => {
            queryClient.setQueryData(["ai-chat-history"], []);
        },
    });

    useEffect(() => {
        if (history.length > 0) {
            setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 120);
        }
    }, [history.length, sendMutation.isPending]);

    const handleSend = (customText?: string) => {
        const text = (customText ?? prompt).trim();
        if (!text || sendMutation.isPending) return;
        sendMutation.mutate(text);
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.iconBtn}>
                        <MaterialCommunityIcons name="close" size={20} color={colors.text} />
                    </Pressable>
                    <View style={{ flex: 1, alignItems: "center" }}>
                        <Text style={styles.title}>Helpdesk AI Assistant</Text>
                        <Text style={styles.subtitle}>Powered by Gemini · 24/7 Support</Text>
                    </View>
                    <Pressable
                        onPress={() => clearMutation.mutate()}
                        style={styles.iconBtn}
                        disabled={history.length === 0 || clearMutation.isPending}
                    >
                        <MaterialCommunityIcons
                            name="trash-can-outline"
                            size={18}
                            color={colors.muted}
                        />
                    </Pressable>
                </View>

                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <FlatList
                        ref={listRef}
                        data={history}
                        keyExtractor={(item) => String(item.id)}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyBox}>
                                <View style={styles.botBadge}>
                                    <MaterialCommunityIcons
                                        name="robot-happy-outline"
                                        size={28}
                                        color={colors.primary}
                                    />
                                </View>
                                <Text style={styles.emptyTitle}>
                                    {isLoading
                                        ? "Loading assistant..."
                                        : "How can I help with your home today?"}
                                </Text>
                                <Text style={styles.emptySub}>
                                    Ask about active requests, unpaid bills, service pricing, or
                                    instant troubleshooting.
                                </Text>
                                <View style={styles.chipsWrap}>
                                    {QUICK_PROMPTS.map((q) => (
                                        <Pressable
                                            key={q}
                                            onPress={() => handleSend(q)}
                                            style={styles.quickChip}
                                        >
                                            <Text style={styles.quickChipText}>{q}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>
                        }
                        renderItem={({ item }) => {
                            const isUser = item.role === "user";
                            return (
                                <View
                                    style={[
                                        styles.msgWrap,
                                        isUser ? styles.msgRight : styles.msgLeft,
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.bubble,
                                            isUser ? styles.bubbleUser : styles.bubbleBot,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.bubbleText,
                                                isUser && { color: colors.onPrimary },
                                            ]}
                                        >
                                            {item.content}
                                        </Text>

                                        {!isUser && item.suggested_category_slug && (
                                            <Pressable
                                                onPress={() => {
                                                    onClose();
                                                    router.push("/(resident)/new-request");
                                                }}
                                                style={styles.bookActionBtn}
                                            >
                                                <MaterialCommunityIcons
                                                    name="wrench-outline"
                                                    size={15}
                                                    color={colors.primary}
                                                />
                                                <Text style={styles.bookActionText}>
                                                    Book {item.suggested_title || "Service"} →
                                                </Text>
                                            </Pressable>
                                        )}
                                    </View>
                                </View>
                            );
                        }}
                        ListFooterComponent={
                            sendMutation.isPending ? (
                                <View style={styles.typingRow}>
                                    <ActivityIndicator size="small" color={colors.primary} />
                                    <Text style={styles.typingText}>Gemini is thinking…</Text>
                                </View>
                            ) : undefined
                        }
                    />

                    <View style={styles.inputBar}>
                        <TextInput
                            placeholder="Ask AI about repairs, bills, or status..."
                            placeholderTextColor={colors.muted}
                            value={prompt}
                            onChangeText={setPrompt}
                            style={styles.input}
                        />
                        <Pressable
                            onPress={() => handleSend()}
                            disabled={!prompt.trim() || sendMutation.isPending}
                            style={[
                                styles.sendBtn,
                                (!prompt.trim() || sendMutation.isPending) && { opacity: 0.5 },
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

    iconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    title: { fontSize: 16, fontWeight: "800", color: colors.text },
    subtitle: { fontSize: 11, color: colors.primary, fontWeight: "600" },
    listContent: { padding: 16, gap: 12, flexGrow: 1 },
    emptyBox: { alignItems: "center", marginTop: 32, paddingHorizontal: 16, gap: 10 },

    botBadge: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    emptyTitle: { fontSize: 17, fontWeight: "800", color: colors.text, textAlign: "center" },
    emptySub: { fontSize: 13, color: colors.muted, textAlign: "center", lineHeight: 19 },
    chipsWrap: { marginTop: 10, gap: 8, width: "100%" },

    quickChip: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        alignItems: "center",
    },

    quickChipText: { fontSize: 13, fontWeight: "600", color: colors.primary },
    msgWrap: { maxWidth: "85%" },
    msgRight: { alignSelf: "flex-end" },
    msgLeft: { alignSelf: "flex-start" },
    bubble: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: 16, gap: 8 },
    bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },

    bubbleBot: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderBottomLeftRadius: 4,
    },

    bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },

    bookActionBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colors.soft,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        alignSelf: "flex-start",
    },

    bookActionText: { fontSize: 12, fontWeight: "700", color: colors.primary },
    typingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
    typingText: { fontSize: 12, color: colors.muted },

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
});