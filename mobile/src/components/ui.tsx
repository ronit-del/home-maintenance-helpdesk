import * as Icons from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ComponentProps, type ReactNode } from "react";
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
import Animated, {
    FadeIn,
    FadeInDown,
    useAnimatedStyle,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import type { Status } from "@/lib/types";

const CARD_ENTRY = FadeInDown.duration(320);
const SHORT_ENTRY = FadeIn.duration(260);

export const colors = {
    primary: "#176B55",
    primaryDark: "#104C3C",
    gradientTop: "#E5F4EB",
    gradientMid: "#F5FAF7",
    background: "#F5F8F6",
    card: "#FFFFFF",
    dark: "#104C3C",
    text: "#192822",
    muted: "#718078",
    soft: "#E7F3ED",
    softText: "#155742",
    border: "#E1EAE5",
    onPrimary: "#FFFFFF",
    danger: "#C2413A",
    warning: "#A76613",
    warningBg: "#FFF4DD",
    success: "#21805D",
};

export const radius = {
    card: 22,
    button: 16,
    input: 14,
    sheet: 30,
};

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 22,
    xxl: 30,
};

export const cardShadow: ViewStyle = Platform.select({
    ios: {
        shadowColor: "#183F32",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.055,
        shadowRadius: 16,
    },
    android: {
        elevation: 2,
    },
    default: {
        boxShadow: "0px 5px 16px rgba(24, 63, 50, 0.055)",
    } as ViewStyle,
})!;

export function BottomFadeOverlay({ height = 72 }: { height?: number }) {
    return (
        <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.88)", colors.card]}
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
        <View style={styles.screen}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.42, 1]}
                style={styles.ambientTopGradient}
            />
            <SafeAreaView edges={["top"]} style={styles.safeArea}>
                {noScroll ? (
                    <View style={styles.screenInner}>{children}</View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.screenInner}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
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
                styles.body,
                { color: muted ? colors.muted : colors.text },
                style,
            ]}
        >
            {children}
        </Text>
    );
}

export function Card({
    children,
    onPress,
    style,
}: {
    children: ReactNode;
    onPress?: () => void;
    style?: ViewStyle;
}) {
    const content = onPress ? (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [
                styles.cardContent,
                pressed && styles.pressedCard,
            ]}
        >
            {children}
        </Pressable>
    ) : (
        <View style={styles.cardContent}>{children}</View>
    );

    return (
        <Animated.View entering={CARD_ENTRY} style={[styles.card, style]}>
            {content}
        </Animated.View>
    );
}

export function Title({ children }: { children: ReactNode }) {
    return <Text style={styles.title}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
    return (
        <View accessibilityRole="alert" style={styles.error}>
            <Icons.MaterialCommunityIcons
                name="alert-circle-outline"
                size={18}
                color={colors.danger}
            />
            <Text style={styles.errorText}>{children}</Text>
        </View>
    );
}

/* const statusLabels: Record<Status, string> = {
    open: "Open",
    assigned: "Assigned",
    in_progress: "In progress",
    resolved: "Resolved",
    closed: "Completed",
    cancelled: "Cancelled",
};

const statusColors: Record<Status, { background: string; foreground: string }> = {
    open: { background: "#EAF1FF", foreground: "#3459A8" },
    assigned: { background: "#F0EBFF", foreground: "#684EB3" },
    in_progress: { background: "#E7F3ED", foreground: "#155742" },
    resolved: { background: "#E5F5EC", foreground: "#1C7552" },
    closed: { background: "#E5F5EC", foreground: "#1C7552" },
    cancelled: { background: "#FDECEA", foreground: "#B23D38" },
}; */

const STATUS_STYLES: Record<
    string,
    { background: string; color: string; label: string }
> = {
    open: {
        background: "#E0F2FE",
        color: "#0369A1",
        label: "Open",
    },
    assigned: {
        background: "#EDE9FE",
        color: "#6D28D9",
        label: "Assigned",
    },
    in_progress: {
        background: "#FEF3C7",
        color: "#B45309",
        label: "In Progress",
    },
    resolved: {
        background: "#DCFCE7",
        color: "#15803D",
        label: "Resolved",
    },
    closed: {
        background: colors.soft,
        color: colors.primary,
        label: "Closed",
    },
    reopened: {
        background: "#FFEDD5",
        color: "#C2410C",
        label: "Reopened",
    },
    cancelled: {
        background: "#FEE2E2",
        color: "#B91C1C",
        label: "Cancelled",
    },
};

export function StatusBadge({ status }: { status: string }) {
    const config = STATUS_STYLES[status] ?? {
        background: colors.soft,
        color: colors.text,
        label: status.replace(/_/g, " "),
    };

    return (
        <View
            style={{
                backgroundColor: config.background,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                alignSelf: "flex-start",
            }}
        >
            <Text
                style={{
                    color: config.color,
                    fontSize: 11,
                    fontWeight: "700",
                    textTransform: "capitalize",
                }}
            >
                {config.label}
            </Text>
        </View>
    );
}

export function Skeleton({
    width,
    height = 14,
}: {
    width: number | `${number}%`;
    height?: number;
}) {
    const animatedStyle = useAnimatedStyle(() => ({
        opacity: withRepeat(
            withSequence(
                withTiming(1, { duration: 720 }),
                withTiming(0.45, { duration: 720 }),
            ),
            -1,
            true,
        ),
    }));

    return (
        <Animated.View
            accessible={false}
            style={[styles.skeleton, { width, height }, animatedStyle]}
        />
    );
}

export function Loading({
    label = "Getting things ready",
}: {
    label?: string;
}) {
    return (
        <View style={styles.loading}>
            <Animated.View entering={SHORT_ENTRY} style={styles.loadingMark}>
                <Icons.MaterialCommunityIcons
                    name="home-heart"
                    size={28}
                    color={colors.primary}
                />
            </Animated.View>
            <Text style={styles.loadingLabel}>{label}</Text>
            <View style={styles.loadingSkeletons}>
                <Skeleton width={132} height={8} />
                <Skeleton width={88} height={8} />
            </View>
        </View>
    );
}

export function Field({
    label,
    error,
    hint,
    style,
    onFocus,
    onBlur,
    editable = true,
    ...props
}: TextInputProps & { label: string; error?: string; hint?: string }) {
    const [focused, setFocused] = useState(false);

    return (
        <View style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <TextInput
                accessibilityLabel={label}
                placeholderTextColor={colors.muted}
                selectionColor={colors.primary}
                editable={editable}
                onFocus={(event) => {
                    setFocused(true);
                    onFocus?.(event);
                }}
                onBlur={(event) => {
                    setFocused(false);
                    onBlur?.(event);
                }}
                {...props}
                style={[
                    styles.input,
                    focused && styles.inputFocused,
                    !editable && styles.inputDisabled,
                    error && styles.inputError,
                    props.multiline && styles.multiline,
                    style,
                ]}
            />
            {error ? (
                <Text accessibilityRole="alert" style={styles.fieldError}>
                    {error}
                </Text>
            ) : hint ? (
                <Text style={styles.fieldHint}>{hint}</Text>
            ) : null}
        </View>
    );
}

type ButtonVariant = "primary" | "secondary" | "soft" | "danger";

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
    variant?: ButtonVariant;
}) {
    const [pressed, setPressed] = useState(false);
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            {
                scale: withSpring(pressed ? 0.975 : 1, { damping: 16, stiffness: 320 }),
            },
        ],
    }));
    const palette = buttonPalettes[variant];

    return (
        <Animated.View style={[styles.buttonMotion, animatedStyle]}>
            <Pressable
                accessibilityRole="button"
                accessibilityState={{
                    disabled: Boolean(disabled || loading),
                    busy: Boolean(loading),
                }}
                onPress={onPress}
                onPressIn={() => setPressed(true)}
                onPressOut={() => setPressed(false)}
                disabled={disabled || loading}
                style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: palette.background },
                    palette.border && { borderWidth: 1, borderColor: palette.border },
                    (disabled || loading) && styles.buttonDisabled,
                    pressed && styles.buttonPressed,
                ]}
            >
                {loading ? (
                    <ActivityIndicator color={palette.foreground} />
                ) : (
                    <Text style={[styles.buttonText, { color: palette.foreground }]}>
                        {label}
                    </Text>
                )}
            </Pressable>
        </Animated.View>
    );
}

export function EmptyState({
    icon,
    title,
    message,
    action,
}: {
    icon: ComponentProps<typeof Icons.MaterialCommunityIcons>["name"];
    title: string;
    message: string;
    action?: ReactNode;
}) {
    return (
        <Animated.View entering={CARD_ENTRY} style={styles.emptyState}>
            <View style={styles.emptyIcon}>
                <Icons.MaterialCommunityIcons
                    name={icon}
                    size={30}
                    color={colors.primary}
                />
            </View>
            <Text style={styles.emptyTitle}>{title}</Text>
            <Text style={styles.emptyMessage}>{message}</Text>
            {action}
        </Animated.View>
    );
}

const buttonPalettes: Record<
    ButtonVariant,
    { background: string; foreground: string; border?: string }
> = {
    primary: { background: colors.primary, foreground: colors.onPrimary },
    secondary: {
        background: colors.card,
        foreground: colors.primary,
        border: colors.border,
    },
    soft: { background: colors.soft, foreground: colors.softText },
    danger: { background: "#C2413A", foreground: colors.onPrimary },
};

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safeArea: { flex: 1 },

    ambientTopGradient: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 300,
    },

    screenInner: {
        width: "100%",
        maxWidth: 720,
        alignSelf: "center",
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: 52,
        gap: spacing.lg,
    },

    body: {
        fontSize: 14,
        lineHeight: 21,
    },

    card: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: "hidden",
        ...cardShadow,
    },

    cardContent: {
        padding: 18,
        gap: 10,
    },

    pressedCard: {
        opacity: 0.92,
        transform: [{ scale: 0.992 }],
    },

    title: {
        fontSize: 26,
        lineHeight: 32,
        fontWeight: "800",
        letterSpacing: -0.5,
        color: colors.text,
    },

    error: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: "#FDECEA",
    },

    errorText: {
        flex: 1,
        color: colors.danger,
        fontSize: 13,
        lineHeight: 18,
        fontWeight: "600",
    },

    statusBadge: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 11,
        paddingVertical: 7,
    },

    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 12, fontWeight: "700" },

    loading: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        backgroundColor: colors.background,
    },

    loadingMark: {
        width: 64,
        height: 64,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.soft,
    },

    loadingLabel: { color: colors.muted, fontSize: 14, fontWeight: "600" },
    loadingSkeletons: { alignItems: "center", gap: 7, marginTop: 4 },

    skeleton: {
        borderRadius: 99,
        backgroundColor: "#DCE8E1",
    },

    field: { gap: 7 },

    fieldLabel: {
        color: colors.text,
        fontSize: 13,
        lineHeight: 18,
        fontWeight: "700",
    },

    input: {
        minHeight: 50,
        backgroundColor: colors.card,
        borderRadius: radius.input,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 15,
        paddingVertical: 13,
        fontSize: 15,
        lineHeight: 20,
        color: colors.text,
    },

    inputFocused: {
        borderColor: colors.primary,
        backgroundColor: "#FCFEFD",
    },

    inputDisabled: {
        backgroundColor: "#EEF2EF",
        color: colors.muted,
    },

    inputError: { borderColor: colors.danger },

    multiline: {
        minHeight: 104,
        textAlignVertical: "top",
    },

    fieldHint: { fontSize: 12, lineHeight: 17, color: colors.muted },

    fieldError: {
        fontSize: 12,
        lineHeight: 17,
        color: colors.danger,
        fontWeight: "600",
    },

    buttonMotion: { width: "100%" },

    button: {
        minHeight: 52,
        borderRadius: radius.button,
        paddingVertical: 15,
        paddingHorizontal: 24,
        alignItems: "center",
        justifyContent: "center",
    },

    buttonDisabled: { opacity: 0.48 },
    buttonPressed: { opacity: 0.9 },

    buttonText: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: "700",
        letterSpacing: 0.1,
    },

    emptyState: {
        alignItems: "center",
        paddingHorizontal: 24,
        paddingVertical: 34,
        gap: 10,
    },

    emptyIcon: {
        width: 64,
        height: 64,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.soft,
        marginBottom: 4,
    },

    emptyTitle: {
        color: colors.text,
        fontSize: 17,
        fontWeight: "800",
        textAlign: "center",
    },

    emptyMessage: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 19,
        textAlign: "center",
        maxWidth: 280,
    },
});
