import { Redirect, Stack } from "expo-router";
import { Loading, colors } from "@/components/ui";
import { useAuth } from "@/services/auth";

export default function TechnicianLayout() {
    const { user, ready } = useAuth();

    if (!ready) return <Loading />;
    if (!user) return <Redirect href="/login" />;
    if (user.role !== "technician") return <Redirect href="/" />;

    return (
        <Stack
            screenOptions={{
                headerTintColor: colors.primary,
                headerStyle: { backgroundColor: colors.background },
                headerTitleStyle: { color: colors.text, fontWeight: "700" },
                animation: "slide_from_right",
                contentStyle: { backgroundColor: colors.background },
            }}
        >
            <Stack.Screen name="jobs/index" options={{ title: "My jobs" }} />
            <Stack.Screen name="jobs/[id]" options={{ title: "Job" }} />
            <Stack.Screen name="account" options={{ title: "Account" }} />
        </Stack>
    );
}