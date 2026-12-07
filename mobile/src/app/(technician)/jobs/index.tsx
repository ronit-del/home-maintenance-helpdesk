import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar, RequestCard, SectionHeader } from "@/components/design";
import { EmptyState, ErrorText, Loading, colors } from "@/components/ui";
import { errorMessage } from "@/services/api";
import { useAuth } from "@/services/auth";
import { requestService } from "@/services";

export default function Jobs() {
    const router = useRouter();
    const { user } = useAuth();

    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestService.list(),
    });

    if (isLoading) return <Loading />;
    const activeJobs = (data ?? []).filter((job) =>
        ["assigned", "in_progress"].includes(job.status),
    ).length;

    return (
        <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
            <FlatList
                contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 15 }}
                data={data ?? []}
                keyExtractor={(item) => String(item.id)}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefetching}
                        onRefresh={() => { void refetch(); }}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
                ListHeaderComponent={
                    <View style={{ gap: 17, marginBottom: 4 }}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            <View>
                                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "600" }}>TECHNICIAN WORKSPACE</Text>
                                <Text style={{ fontSize: 25, fontWeight: "800", letterSpacing: -0.5, color: colors.text, marginTop: 4 }}>
                                    Hello, {user?.name.split(" ")[0]}
                                </Text>
                                <Text style={{ fontSize: 12, color: colors.muted, marginTop: 3 }}>Your assigned work, in one place.</Text>
                            </View>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Open account"
                                onPress={() => router.push("/account")}
                            >
                                <Avatar name={user?.name ?? ""} />
                            </Pressable>
                        </View>
                        <View style={{ flexDirection: "row", gap: 10 }}>
                            <View style={{ flex: 1, padding: 15, backgroundColor: colors.card, borderRadius: 19, borderWidth: 1, borderColor: colors.border }}>
                                <Text style={{ fontSize: 22, fontWeight: "800", color: colors.text }}>{data?.length ?? 0}</Text>
                                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.muted, marginTop: 3 }}>Assigned jobs</Text>
                            </View>
                            <View style={{ flex: 1, padding: 15, backgroundColor: colors.soft, borderRadius: 19, borderWidth: 1, borderColor: colors.border }}>
                                <Text style={{ fontSize: 22, fontWeight: "800", color: colors.primary }}>{activeJobs}</Text>
                                <Text style={{ fontSize: 11, fontWeight: "600", color: colors.softText, marginTop: 3 }}>Need attention</Text>
                            </View>
                        </View>
                        <SectionHeader title="Job queue" />
                        {error && <ErrorText>{errorMessage(error)}</ErrorText>}
                    </View>
                }
                ListEmptyComponent={!error ? (
                    <EmptyState
                        icon="briefcase-check-outline"
                        title="You’re all caught up"
                        message="New jobs assigned to you will appear here."
                    />
                ) : undefined}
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
