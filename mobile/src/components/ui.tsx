import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputProps,
    type TextStyle,
    type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Status } from "@/lib/types";

export const colors = {
    primary: "#0B6E4F",
    primaryDark: "#064E3B",
    gradientTop: "#A7F3D0",
    gradientMid: "#ECFDF5",
    background: "#F6FBF9",
    card: "#FFFFFF",
    dark: "#064E3B",
    text: "#0F172A",
    muted: "#64748B",
    soft: "#D1FAE5",
    softText: "#065F46",
    border: "#D1E7DD",
    onPrimary: "#FFFFFF",
    danger: "#DC2626",
    warning: "#F59E0B",
    success: "#10B981",
};

export const radius = {
    card: 22,
    button: 999,
    input: 16,
    sheet: 32,
};

export const cardShadow: ViewStyle = Platform.select({
    ios: {
        shadowColor: "#0B6E4F",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
    },
    android: {
        elevation: 3,
    },
    default: {
        boxShadow: "0px 6px 20px rgba(11, 110, 79, 0.08)",
    } as ViewStyle,
})!;

export function BottomFadeOverlay({ height = 72 }: { height?: number }) {
    return (
        <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.88)", "#FFFFFF"]}
            locations={[0, 0.6, 1]}
            pointerEvents="none"
            style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height,
            }}
        />
    );
}

export function Screen({
    children,
    noScroll = false,
}: {
    children: ReactNode;
    noScroll?: boolean;
}) {
    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.4, 1]}
                style={styles.ambientTopGradient}
            />
            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                {noScroll ? (
                    <View style={styles.screenInner}>{children}</View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.screenInner}
                        showsVerticalScrollIndicator={false}
                    >
                        {children}
                    </ScrollView>
                )}
            </SafeAreaView>
        </View>
    );
}

export function Body({
    children,
    muted,
    style,
}: {
    children: ReactNode;
    muted?: boolean;
    style?: TextStyle;
}) {
    return (
        <Text
            style={[
                {
                    fontSize: 14,
                    lineHeight: 20,
                    color: muted ? colors.muted : colors.text,
                },
                style,
            ]}
        >
            {children}
        </Text>
    );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
    const Wrapper = onPress ? Pressable : View;
    return (
        <Wrapper onPress={onPress} style={styles.card}>
            {children}
        </Wrapper>
    );
}

export function Title({ children }: { children: ReactNode }) {
    return <Text style={styles.title}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
    return (
        <Text style={{ color: colors.danger, fontSize: 13, fontWeight: "600" }}>
            {children}
        </Text>
    );
}

const statusLabels: Record<Status, string> = {
    open: "Open",
    assigned: "Assigned",
    in_progress: "In progress",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: Status }) {
    const isCancelled = status === "cancelled";
    const isComplete = status === "closed" || status === "resolved";

    return (
        <View
            style={{
                alignSelf: "flex-start",
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 5,
                backgroundColor: isCancelled ? "#FEE2E2" : isComplete ? "#D1FAE5" : colors.soft,
            }}
        >
            <Text
                style={{
                    color: isCancelled ? colors.danger : isComplete ? "#065F46" : colors.softText,
                    fontSize: 12,
                    fontWeight: "600",
                }}
            >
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

export function Field({ label, ...props }: TextInputProps & { label: string }) {
    return (
        <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: colors.text }}>
                {label}
            </Text>
            <TextInput
                placeholderTextColor={colors.muted}
                {...props}
                style={[
                    styles.input,
                    props.multiline && { minHeight: 88, textAlignVertical: "top" },
                    props.style,
                ]}
            />
        </View>
    );
}

export function Button({
    label,
    onPress,
    loading,
    disabled,
    variant = "primary",
}: {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    variant?: "primary" | "secondary" | "soft" | "danger";
}) {
    const isPrimary = variant === "primary";
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [
                styles.button,
                isPrimary ? styles.buttonPrimary : styles.buttonSoft,
                (disabled || loading) && { opacity: 0.5 },
                pressed && { transform: [{ scale: 0.99 }] },
            ]}
        >
            {loading ? (
                <ActivityIndicator
                    color={isPrimary ? colors.onPrimary : colors.primary}
                />
            ) : (
                <Text
                    style={[
                        styles.buttonText,
                        { color: isPrimary ? colors.onPrimary : colors.primary },
                    ]}
                >
                    {label}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    ambientTopGradient: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 260,
    },

    card: {
        backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 8,
        borderWidth: 1, borderColor: colors.border,
    },

    screenInner: {
        padding: 20,
        paddingBottom: 48,
        gap: 14,
    },

    input: {
        backgroundColor: colors.card,
        borderRadius: radius.input,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: colors.text,
        ...cardShadow,
    },

    button: {
        borderRadius: radius.button,
        paddingVertical: 15,
        paddingHorizontal: 24,
        alignItems: "center",
        justifyContent: "center",
    },

    buttonPrimary: {
        backgroundColor: colors.primary,
        ...cardShadow,
    },

    buttonSoft: {
        backgroundColor: colors.soft,
    },

    buttonText: {
        fontSize: 15,
        fontWeight: "700",
    },

    title: { fontSize: 24, fontWeight: "700", color: colors.text },
});
