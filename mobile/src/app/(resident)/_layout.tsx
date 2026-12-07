import { Redirect, Stack } from "expo-router";
import { Loading, colors } from "@/components/ui";
import { useAuth } from "@/services/auth";

export default function ResidentLayout() {
    const { user, ready } = useAuth();

    if (!ready) return <Loading />;
    if (!user) return <Redirect href="/welcome" />;
    if (user.role !== "resident") return <Redirect href="/" />;
    // if (user.role !== "resident") return <Redirect href="/" />;

    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: "slide_from_right",
                contentStyle: { backgroundColor: colors.background },
            }}
        >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="category/[id]" />
            <Stack.Screen name="service/[id]" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="payment" />
            <Stack.Screen name="booking-confirmed" />
            <Stack.Screen
                name="requests/[id]"
                options={{
                    headerShown: true,
                    title: "Request details",
                    headerBackTitle: "Requests",
                    headerTintColor: colors.primary,
                    headerStyle: { backgroundColor: colors.background },
                    headerTitleStyle: { color: colors.text, fontWeight: "700" },
                }}
            />
        </Stack>
    );
}