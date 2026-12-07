import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, EmptyState, Screen, Title } from "@/components/ui";

export default function BillDetails() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    return (
        <Screen>
            <Title>Bill details</Title>
            <EmptyState
                icon="receipt-text-outline"
                title="No bill details available"
                message={id ? `Bill #${id} does not have details available yet.` : "Bill details are not available yet."}
                action={
                    <Button
                        label="Back to bills"
                        variant="secondary"
                        onPress={() => router.replace("/(resident)/(tabs)/bills")}
                    />
                }
            />
        </Screen>
    );
}
