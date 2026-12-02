import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";

import {
    Body, Button, Card, ErrorText, Loading, Screen, StatusBadge, Title,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { MaintenanceRequest, Status } from "@/lib/types";

export default function RequestDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ["requests", id],
        queryFn: async () => (await api.get<MaintenanceRequest>(`/requests/${id}`)).data,
    });

    const change = useMutation({
        mutationFn: (status: Status) => api.patch(`/requests/${id}/status`, { status }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["requests"] }),
    });

    if (isLoading) return <Loading />;
    if (!data) return <Screen><ErrorText>{errorMessage(error)}</ErrorText></Screen>;

    return (
        <Screen>
            <Title>{data.title}</Title>
            <StatusBadge status={data.status} />
            <Card>
                <Body>{data.description}</Body>
                <Body muted>
                    {data.category} · Flat {data.unit.building}-{data.unit.flat_number}
                </Body>
                <Body muted>
                    {data.assigned_to_id ? "A technician is assigned." : "No technician assigned yet."}
                </Body>
            </Card>
            {change.error && <ErrorText>{errorMessage(change.error)}</ErrorText>}

            {data.status === "open" && (
                <Button label="Cancel request" variant="danger" loading={change.isPending}
                    onPress={() => change.mutate("cancelled")} />
            )}
            {data.status === "resolved" && (
                <>
                    <Button label="Confirm it's fixed" loading={change.isPending}
                        onPress={() => change.mutate("closed")} />
                    <Button label="Not fixed, reopen" variant="secondary" loading={change.isPending}
                        onPress={() => change.mutate("in_progress")} />
                </>
            )}
        </Screen>
    );
}