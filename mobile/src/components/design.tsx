import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import {
    KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StatusBadge, colors, radius } from "@/components/ui";
import type { MaintenanceRequest, ServiceCategory } from "@/lib/types";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export const TAB_SPACE = 110;

export const categoryIcons: Record<string, IconName> = {
    plumbing: "pipe-wrench",
    electrical: "flash",
    carpentry: "hammer",
    appliance: "washing-machine",
    cleaning: "broom",
    other: "dots-horizontal-circle",
};

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function categoryIcon(category: Pick<ServiceCategory, "slug" | "icon">): IconName {
    return categoryIcons[category.slug] ?? (category.icon as IconName) ?? "wrench";
}

export function IconBadge({ name, size = 48 }: { name: IconName; size?: number }) {
    return (
        <View
            style={{
                width: size, height: size, borderRadius: size / 3,
                backgroundColor: colors.soft, alignItems: "center", justifyContent: "center",
            }}
        >
            <MaterialCommunityIcons name={name} size={size * 0.5} color={colors.softText} />
        </View>
    );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
    return (
        <View
            style={{
                width: size, height: size, borderRadius: size / 2,
                backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
            }}
        >
            <Text style={{ color: colors.onPrimary, fontSize: size * 0.4, fontWeight: "700" }}>
                {name.trim().charAt(0).toUpperCase() || "?"}
            </Text>
        </View>
    );
}

export function SectionHeader({
    title, actionLabel, onAction,
}: { title: string; actionLabel?: string; onAction?: () => void }) {
    return (
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>{title}</Text>
            {actionLabel && onAction && (
                <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
                    <Text style={{ color: colors.primary, fontWeight: "600" }}>{actionLabel}</Text>
                </Pressable>
            )}
        </View>
    );
}

export function Chip({
    label, selected, onPress,
}: { label: string; selected: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={onPress}
            style={{
                paddingHorizontal: 18, paddingVertical: 9, borderRadius: 999,
                backgroundColor: selected ? colors.primary : colors.card,
                borderWidth: 1, borderColor: selected ? colors.primary : colors.border,
            }}
        >
            <Text style={{ color: selected ? colors.onPrimary : colors.text, fontWeight: "600" }}>
                {label}
            </Text>
        </Pressable>
    );
}

export function RequestCard({
    item, onPress,
}: { item: MaintenanceRequest; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View details for ${item.title}`}
            onPress={onPress}
            style={{
                backgroundColor: colors.card, borderRadius: radius.card, padding: 16, gap: 12,
                borderWidth: 1, borderColor: colors.border,
            }}
        >
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <IconBadge name={categoryIcon(item.category)} />
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }} numberOfLines={1}>
                        {item.title}
                    </Text>
                    <Text style={{ color: colors.muted }} numberOfLines={1}>
                        {item.category.name} · {item.address.area_locality}, {item.address.city}
                    </Text>
                </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <StatusBadge status={item.status} />
                <Text style={{ color: colors.muted }}>{capitalize(item.priority)} priority</Text>
            </View>
            <View
                style={{
                    backgroundColor: colors.soft, borderRadius: 999, paddingVertical: 10,
                    flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6,
                }}
            >
                <MaterialCommunityIcons name="eye-outline" size={18} color={colors.softText} />
                <Text style={{ color: colors.softText, fontWeight: "600" }}>View details</Text>
            </View>
        </Pressable>
    );
}

export function AuthShell({
    title, subtitle, children,
}: { title: string; subtitle: string; children: ReactNode }) {
    return (
        <View style={{ flex: 1, backgroundColor: colors.primary }}>
            <SafeAreaView edges={["top"]} style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 32, gap: 8 }}>
                <View
                    style={{
                        width: 52, height: 52, borderRadius: 16, backgroundColor: colors.card,
                        alignItems: "center", justifyContent: "center", marginBottom: 8,
                    }}
                >
                    <MaterialCommunityIcons name="hammer-wrench" size={28} color={colors.primary} />
                </View>
                <Text style={{ color: colors.onPrimary, fontSize: 28, fontWeight: "700" }}>{title}</Text>
                <Text style={{ color: colors.soft, fontSize: 16 }}>{subtitle}</Text>
            </SafeAreaView>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView
                    style={{
                        flex: 1, backgroundColor: colors.background,
                        borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet,
                    }}
                    contentContainerStyle={{ padding: 24, gap: 16 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}