import { EmptyState, Screen, Title } from "@/components/ui";

export default function Bills() {
    return (
        <Screen>
            <Title>Bills & payments</Title>
            <EmptyState
                icon="receipt-text-outline"
                title="No bills yet"
                message="Bills and payment details will appear here when available."
            />
        </Screen>
    );
}
