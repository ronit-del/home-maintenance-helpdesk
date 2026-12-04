import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";

import {
    Body, Button, Card, ErrorText, Loading, Screen, StatusBadge, Title,
} from "@/components/ui";
import { errorMessage } from "@/services/api";
import { formatAddress, type Status } from "@/lib/types";
import { requestService } from "@/services";

export default function RequestDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ["requests", id],
        queryFn: async () => (await requestService.getById(id)),
    });

    const change = useMutation({
        mutationFn: (status: Status) => requestService.updateStatus(id, status),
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
                <Body muted>{data.category.name} · {data.address.city} · {data.priority} priority</Body>
                <Body muted>Address: {formatAddress(data.address)}</Body>
                {data.contact_phone && <Body muted>Phone: {data.contact_phone}</Body>}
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