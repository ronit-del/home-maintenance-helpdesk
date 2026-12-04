import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Pressable, RefreshControl, ScrollView, Text, TextInput, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    Avatar, IconBadge, RequestCard, SectionHeader, TAB_SPACE, capitalize, categoryIcons,
} from "@/components/design";
import { Body, ErrorText, Loading, colors, radius } from "@/components/ui";
import { errorMessage } from "@/services/api";
import { useAuth } from "@/services/auth";
import type { MaintenanceRequest } from "@/lib/types";
import { catalogService, requestService } from "@/services";

const finished = ["closed", "cancelled"];

export default function ResidentHome() {
    const router = useRouter();
    const { user } = useAuth();
    const [search, setSearch] = useState("");

    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestService.list(),
    });

    const categoriesQuery = useQuery({
        queryKey: ["categories"],
        queryFn: () => catalogService.list(),
    });
    const categories = categoriesQuery.data ?? [];

    if (isLoading) return <Loading />;

    const term = search.trim().toLowerCase();
    const active = (data ?? []).filter(
        (r: MaintenanceRequest) => !finished.includes(r.status) && r.title.toLowerCase().includes(term),
    );

    return (
        <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
            <ScrollView
                contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: TAB_SPACE + 20 }}
                refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} />}
                keyboardShouldPersistTaps="handled"
            >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <View>
                        <Text style={{ color: colors.muted }}>Welcome back</Text>
                        <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text }}>
                            Hello, {user?.name.split(" ")[0]}
                        </Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Open profile"
                        onPress={() => router.push("/profile")}>
                        <Avatar name={user?.name ?? ""} />
                    </Pressable>
                </View>

                <View
                    style={{
                        flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card,
                        borderRadius: 999, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border,
                    }}
                >
                    <MaterialCommunityIcons name="magnify" size={22} color={colors.muted} />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search your requests"
                        accessibilityLabel="Search your requests"
                        placeholderTextColor={colors.muted}
                        style={{ flex: 1, paddingVertical: 12, fontSize: 16, color: colors.text }}
                    />
                </View>

                <View style={{ gap: 12 }}>
                    <SectionHeader title="Categories" />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                        {categories.map((c) => (
                            <Pressable
                                key={c.id}
                                accessibilityRole="button"
                                accessibilityLabel={`Book ${c.name}`}
                                onPress={() =>
                                    router.push({
                                        pathname: "/new-request",
                                        params: { categoryId: String(c.id) },
                                    })
                                }
                                style={{
                                    alignItems: "center",
                                    gap: 8,
                                    backgroundColor: colors.card,
                                    borderRadius: radius.card,
                                    paddingVertical: 12,
                                    paddingHorizontal: 14,
                                    minWidth: 96,
                                    borderWidth: 1,
                                    borderColor: colors.border,
                                }}
                            >
                                <IconBadge name={(c.icon as any) || "wrench"} size={44} />
                                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }} numberOfLines={1}>
                                    {c.name}
                                </Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                </View>

                <View
                    style={{
                        backgroundColor: colors.primary, borderRadius: radius.card + 4, padding: 20,
                        gap: 12, overflow: "hidden",
                    }}
                >
                    <MaterialCommunityIcons
                        name="hammer-wrench" size={130} color={colors.onPrimary}
                        style={{ position: "absolute", right: -10, bottom: -10, opacity: 0.15 }}
                    />
                    <Text style={{ color: colors.soft, fontWeight: "600" }}>Need a repair?</Text>
                    <Text style={{ color: colors.onPrimary, fontSize: 22, fontWeight: "700", maxWidth: "65%" }}>
                        Something needs fixing?
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push("/new-request")}
                        style={{
                            alignSelf: "flex-start", backgroundColor: colors.card, borderRadius: 999,
                            paddingHorizontal: 18, paddingVertical: 10, flexDirection: "row", gap: 6,
                            alignItems: "center",
                        }}
                    >
                        <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
                        <Text style={{ color: colors.primary, fontWeight: "700" }}>Report a problem</Text>
                    </Pressable>
                </View>

                <View style={{ gap: 12 }}>
                    <SectionHeader title="My active requests" actionLabel="View all"
                        onAction={() => router.push("/requests")} />
                    {error && <ErrorText>{errorMessage(error)}</ErrorText>}
                    {!error && active.length === 0 && (
                        <Body muted>{term ? "No matching requests." : "No active requests."}</Body>
                    )}
                    {active.map((item: MaintenanceRequest) => (
                        <RequestCard
                            key={item.id}
                            item={item}
                            onPress={() =>
                                router.push({ pathname: "/requests/[id]", params: { id: String(item.id) } })
                            }
                        />
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}