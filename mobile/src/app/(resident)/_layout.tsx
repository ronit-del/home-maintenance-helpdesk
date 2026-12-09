import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/services/auth";

export default function ResidentLayout() {
    const { user, ready } = useAuth();

    if (!ready) return null;
    if (!user) return <Redirect href="/(auth)/login" />;
    if (user.role === "technician") {
        return <Redirect href="/(technician)/(tabs)/home" />;
    }

    return <Stack screenOptions={{ headerShown: false }} />;
}
