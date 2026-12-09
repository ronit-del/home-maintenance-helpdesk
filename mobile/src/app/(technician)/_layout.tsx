import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/services/auth";

export default function TechnicianLayout() {
    const { user, ready } = useAuth();

    if (!ready) return null;
    if (!user) return <Redirect href="/(auth)/login" />;
    if (user.role !== "technician") {
        return <Redirect href="/(resident)/(tabs)/home" />;
    }

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="notifications" />
        </Stack>
    );
}
