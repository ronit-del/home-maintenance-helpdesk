import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";

import {
    Body, Button, Card, ErrorText, Field, Loading, Screen, StatusBadge, Title,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { MaintenanceRequest, Status } from "@/lib/types";

export default function JobDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const queryClient = useQueryClient();
    const [declining, setDeclining] = useState(false);
    const [reason, setReason] = useState("");

    const { data, isLoading, error } = useQuery({
        queryKey: ["requests", id],
        queryFn: async () => (await api.get<MaintenanceRequest>(`/requests/${id}`)).data,
    });

    const refresh = () => queryClient.invalidateQueries({ queryKey: ["requests"] });
    const accept = useMutation({ mutationFn: () => api.post(`/requests/${id}/accept`), onSuccess: refresh });
    const decline = useMutation({
        mutationFn: () => api.post(`/requests/${id}/decline`, { reason }),
        onSuccess: refresh,
    });
    const change = useMutation({
        mutationFn: (status: Status) => api.patch(`/requests/${id}/status`, { status }),
        onSuccess: refresh,
    });

    if (isLoading) return <Loading />;
    if (!data) return <Screen><ErrorText>{errorMessage(error)}</ErrorText></Screen>;

    const actionError = accept.error ?? decline.error ?? change.error;
    const busy = accept.isPending || decline.isPending || change.isPending;

    return (
        <Screen>
            <Title>{data.title}</Title>
            <StatusBadge status={data.status} />
            <Card>
                <Body>{data.description}</Body>
                <Body muted>
                    {data.category} · Flat {data.unit.building}-{data.unit.flat_number} · {data.priority} priority
                </Body>
            </Card>
            {actionError && <ErrorText>{errorMessage(actionError)}</ErrorText>}

            {data.status === "assigned" && !data.accepted_at && !declining && (
                <>
                    <Button label="Accept job" loading={accept.isPending} disabled={busy}
                        onPress={() => accept.mutate()} />
                    <Button label="Decline job" variant="danger" disabled={busy}
                        onPress={() => setDeclining(true)} />
                </>
            )}
            {data.status === "assigned" && !data.accepted_at && declining && (
                <>
                    <Field label="Reason for declining" value={reason} onChangeText={setReason} multiline />
                    <Button label="Confirm decline" variant="danger" loading={decline.isPending}
                        disabled={reason.trim().length < 3 || busy} onPress={() => decline.mutate()} />
                    <Button label="Back" variant="secondary" onPress={() => setDeclining(false)} />
                </>
            )}
            {data.status === "assigned" && data.accepted_at && (
                <Button label="Start work" loading={change.isPending} disabled={busy}
                    onPress={() => change.mutate("in_progress")} />
            )}
            {data.status === "in_progress" && (
                <Button label="Mark resolved" loading={change.isPending} disabled={busy}
                    onPress={() => change.mutate("resolved")} />
            )}
        </Screen>
    );
}