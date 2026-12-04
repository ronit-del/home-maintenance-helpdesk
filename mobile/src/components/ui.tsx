import type { ReactNode } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Status } from "@/lib/types";
import { colors, radius } from "@/theme";

export { colors, radius };

export const statusLabels: Record<Status, string> = {
    open: "Open",
    assigned: "Assigned",
    in_progress: "In progress",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
};

const statusColors: Record<Status, { bg: string; fg: string }> = {
    open: { bg: "#DBEAFE", fg: "#1E3A8A" },
    assigned: { bg: "#E0E7FF", fg: "#3730A3" },
    in_progress: { bg: "#FEF3C7", fg: "#78350F" },
    resolved: { bg: "#D1FAE5", fg: "#065F46" },
    closed: { bg: "#E5E7EB", fg: "#374151" },
    cancelled: { bg: "#FEE2E2", fg: "#7F1D1D" },
};

export function Screen({
    children,
    scroll = true,
}: {
    children: ReactNode;
    scroll?: boolean;
}) {
    return (
        <SafeAreaView style={styles.screen} edges={["bottom", "left", "right"]}>
            {scroll ? (
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    {children}
                </ScrollView>
            ) : (
                <View style={styles.content}>{children}</View>
            )}
        </SafeAreaView>
    );
}

export function Title({ children }: { children: ReactNode }) {
    return <Text style={styles.title}>{children}</Text>;
}

export function Body({
    children,
    muted,
}: {
    children: ReactNode;
    muted?: boolean;
}) {
    return (
        <Text style={[styles.body, muted && { color: colors.muted }]}>
            {children}
        </Text>
    );
}

export function ErrorText({ children }: { children?: string | null }) {
    return children ? (
        <Text style={styles.error} accessibilityRole="alert">
            {children}
        </Text>
    ) : null;
}

export function Button({
    label,
    onPress,
    loading,
    variant = "primary",
    disabled,
}: {
    label: string;
    onPress: () => void;
    loading?: boolean;
    variant?: "primary" | "secondary" | "danger";
    disabled?: boolean;
}) {
    const off = loading || disabled;
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            disabled={off}
            style={[styles.button, styles[variant], off && { opacity: 0.6 }]}
        >
            {loading ? (
                <ActivityIndicator
                    color={variant === "primary" ? colors.onPrimary : colors.primary}
                />
            ) : (
                <Text
                    style={[
                        styles.buttonText,
                        variant !== "primary" && styles[`${variant}Text`],
                    ]}
                >
                    {label}
                </Text>
            )}
        </Pressable>
    );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
    return (
        <View style={{ gap: 6 }}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                {...props}
                accessibilityLabel={label}
                placeholderTextColor={colors.muted}
                style={[
                    styles.input,
                    props.multiline && { minHeight: 110, textAlignVertical: "top" },
                ]}
            />
        </View>
    );
}

export function Card({
    children,
    onPress,
}: {
    children: ReactNode;
    onPress?: () => void;
}) {
    const Wrapper = onPress ? Pressable : View;
    return (
        <Wrapper onPress={onPress} style={styles.card}>
            {children}
        </Wrapper>
    );
}

export function StatusBadge({ status }: { status: Status }) {
    const { bg, fg } = statusColors[status];
    return (
        <View style={[styles.badge, { backgroundColor: bg }]}>
            <Text style={{ color: fg, fontWeight: "600", fontSize: 12 }}>
                {statusLabels[status]}
            </Text>
        </View>
    );
}

export function Loading() {
    return (
        <View
            style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.background,
            }}
        >
            <ActivityIndicator size="large" color={colors.primary} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, gap: 16 },
    title: { fontSize: 24, fontWeight: "700", color: colors.text },
    body: { fontSize: 16, color: colors.text, lineHeight: 22 },
    error: { color: colors.danger, fontSize: 14 },
    label: { fontSize: 14, fontWeight: "600", color: colors.text },

    input: {
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.input,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        color: colors.text,
    },

    button: {
        borderRadius: radius.button,
        paddingVertical: 14,
        alignItems: "center",
        borderWidth: 1,
    },

    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    secondary: { backgroundColor: colors.card, borderColor: colors.primary },
    danger: { backgroundColor: colors.card, borderColor: colors.danger },
    buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
    secondaryText: { color: colors.primary },
    dangerText: { color: colors.danger },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },

    badge: {
        alignSelf: "flex-start",
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
});
