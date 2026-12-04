import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Body, Button, Card, ErrorText, Field, Loading, Screen, StatusBadge, Title } from "@/components/ui";
import { errorMessage } from "@/services/api";
import { formatAddress, type Status } from "@/lib/types";
import { requestService } from "@/services";

export default function JobDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const queryClient = useQueryClient();
    const [declining, setDeclining] = useState(false);
    const [reason, setReason] = useState("");

    const { data, isLoading, error } = useQuery({
        queryKey: ["requests", id],
        queryFn: async () => await requestService.getById(id),
    });

    const refresh = () => queryClient.invalidateQueries({ queryKey: ["requests"] });

    const accept = useMutation({
        mutationFn: () => requestService.acceptJob(id),
        onSuccess: refresh,
    });

    const decline = useMutation({
        mutationFn: () => requestService.declineJob(id, reason),
        onSuccess: refresh,
    });

    const change = useMutation({
        mutationFn: (status: Status) => requestService.updateStatus(id, status),
        onSuccess: refresh,
    });

    if (isLoading) return <Loading />;
    if (!data)
        return (
            <Screen>
                <ErrorText>{errorMessage(error)}</ErrorText>
            </Screen>
        );

    const actionError = accept.error ?? decline.error ?? change.error;
    const busy = accept.isPending || decline.isPending || change.isPending;

    return (
        <Screen>
            <Title>{data.title}</Title>
            <StatusBadge status={data.status} />

            <Card>
                <Body>{data.description}</Body>
                <Body muted>
                    {data.category.name} · {data.address.city} · {data.priority} priority
                </Body>
                <Body muted>Address: {formatAddress(data.address)}</Body>
                {data.contact_phone && <Body muted>Phone: {data.contact_phone}</Body>}
            </Card>

            {actionError && <ErrorText>{errorMessage(actionError)}</ErrorText>}

            {data.status === "assigned" && !data.accepted_at && !declining && (
                <>
                    <Button
                        label="Accept job"
                        loading={accept.isPending}
                        disabled={busy}
                        onPress={() => accept.mutate()}
                    />
                    <Button
                        label="Decline job"
                        variant="danger"
                        disabled={busy}
                        onPress={() => setDeclining(true)}
                    />
                </>
            )}

            {data.status === "assigned" && !data.accepted_at && declining && (
                <>
                    <Field
                        label="Reason for declining"
                        value={reason}
                        onChangeText={setReason}
                        multiline
                    />
                    <Button
                        label="Confirm decline"
                        variant="danger"
                        loading={decline.isPending}
                        disabled={reason.trim().length < 3 || busy}
                        onPress={() => decline.mutate()}
                    />
                    <Button
                        label="Back"
                        variant="secondary"
                        onPress={() => setDeclining(false)}
                    />
                </>
            )}

            {data.status === "assigned" && data.accepted_at && (
                <Button
                    label="Start work"
                    loading={change.isPending}
                    disabled={busy}
                    onPress={() => change.mutate("in_progress")}
                />
            )}

            {data.status === "in_progress" && (
                <Button
                    label="Mark resolved"
                    loading={change.isPending}
                    disabled={busy}
                    onPress={() => change.mutate("resolved")}
                />
            )}
        </Screen>
    );
}
