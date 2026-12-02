import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar, RequestCard, SectionHeader } from "@/components/design";
import { Body, ErrorText, Loading, colors } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { MaintenanceRequest } from "@/lib/types";

export default function Jobs() {
    const router = useRouter();
    const { user } = useAuth();
    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ["requests"],
        queryFn: async () => (await api.get<MaintenanceRequest[]>("/requests")).data,
    });

    if (isLoading) return <Loading />;

    return (
        <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
            <FlatList
                contentContainerStyle={{ padding: 20, gap: 14 }}
                data={data ?? []}
                keyExtractor={(item) => String(item.id)}
                refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} />}
                ListHeaderComponent={
                    <View style={{ gap: 16, marginBottom: 4 }}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            <View>
                                <Text style={{ color: colors.muted }}>Technician portal</Text>
                                <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text }}>
                                    Hello, {user?.name.split(" ")[0]}
                                </Text>
                            </View>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Open account"
                                onPress={() => router.push("/account")}
                            >
                                <Avatar name={user?.name ?? ""} />
                            </Pressable>
                        </View>
                        <SectionHeader title={`Assigned jobs (${data?.length ?? 0})`} />
                        {error && <ErrorText>{errorMessage(error)}</ErrorText>}
                    </View>
                }
                ListEmptyComponent={!error ? <Body muted>No jobs assigned to you.</Body> : undefined}
                renderItem={({ item }) => (
                    <RequestCard
                        item={item}
                        onPress={() => router.push({ pathname: "/jobs/[id]", params: { id: String(item.id) } })}
                    />
                )}
            />
        </SafeAreaView>
    );
}