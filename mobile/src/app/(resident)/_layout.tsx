import { Redirect, Stack } from "expo-router";

import { Loading, colors } from "@/components/ui";
import { useAuth } from "@/services/auth";

export default function ResidentLayout() {
    const { user, ready } = useAuth();

    if (!ready) return <Loading />;
    if (!user) return <Redirect href="/login" />;
    if (user.role !== "resident") return <Redirect href="/" />;

    return (
        <Stack
            screenOptions={{
                headerTintColor: colors.primary,
                headerStyle: { backgroundColor: colors.background },
                headerShadowVisible: false,
            }}
        >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="new-request" options={{ title: "Report a problem" }} />
            <Stack.Screen name="requests/[id]" options={{ title: "Request details" }} />
        </Stack>
    );
}