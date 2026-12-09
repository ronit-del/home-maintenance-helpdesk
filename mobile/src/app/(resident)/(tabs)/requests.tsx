import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chip, RequestCard, TAB_SPACE } from "@/components/design";
import { EmptyState, ErrorText, Loading, colors } from "@/components/ui";
import { errorMessage } from "@/services/api";
import type { MaintenanceRequest } from "@/lib/types";
import { requestService } from "@/services";

const filters = {
    All: () => true,
    Active: (r: MaintenanceRequest) => ["open", "assigned", "in_progress"].includes(r.status),
    Completed: (r: MaintenanceRequest) => ["resolved", "closed", "cancelled"].includes(r.status),
};
type Filter = keyof typeof filters;

export default function Requests() {
    const router = useRouter();
    const [filter, setFilter] = useState<Filter>("All");
    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ["requests"],
        queryFn: () => requestService.list(),
    });

    if (isLoading) return <Loading />;

    return (
        <SafeAreaView
            edges={["top"]}
            style={{ flex: 1, backgroundColor: colors.background }}
        >
            <FlatList
                contentContainerStyle={{
                    padding: 20,
                    gap: 14,
                    paddingBottom: TAB_SPACE + 20,
                }}
                data={(data ?? []).filter(filters[filter])}
                keyExtractor={(item) => String(item.id)}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefetching}
                        onRefresh={() => {
                            void refetch();
                        }}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
                ListHeaderComponent={
                    <View style={{ gap: 14 }}>
                        <View style={{ gap: 4 }}>
                            <Text
                                style={{ color: colors.muted, fontSize: 12, fontWeight: "600" }}
                            >
                                Your home services
                            </Text>
                            <Text
                                style={{
                                    fontSize: 26,
                                    fontWeight: "800",
                                    letterSpacing: -0.5,
                                    color: colors.text,
                                }}
                            >
                                My requests
                            </Text>
                        </View>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                            {(Object.keys(filters) as Filter[]).map((name) => (
                                <Chip
                                    key={name}
                                    label={name}
                                    selected={filter === name}
                                    onPress={() => setFilter(name)}
                                />
                            ))}
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    error ? (
                        <ErrorText>{errorMessage(error)}</ErrorText>
                    ) : (
                        <EmptyState
                            icon={
                                filter === "Completed"
                                    ? "check-circle-outline"
                                    : "clipboard-text-outline"
                            }
                            title={
                                filter === "All"
                                    ? "No requests yet"
                                    : `No ${filter.toLowerCase()} requests`
                            }
                            message={
                                filter === "All"
                                    ? "Your maintenance requests will show up here once you book a service."
                                    : "Try another filter to see more of your requests."
                            }
                        />
                    )
                }
                renderItem={({ item }) => (
                    <RequestCard
                        item={item}
                        onPress={() =>
                            router.push({
                                pathname: "/requests/[id]",
                                params: { id: String(item.id) },
                            })
                        }
                    />
                )}
            />
        </SafeAreaView>
    );
}
