import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";
import { AuthProvider, useAuth } from "@/services/auth";
import { usePushNotifications } from "@/services/usePushNotifications";

function RootNavigator() {
    const { user } = useAuth();

    usePushNotifications(Boolean(user), user?.role);
    return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
    const [queryClient] = useState(() => new QueryClient());

    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <RootNavigator />
            </AuthProvider>
        </QueryClientProvider>
    );
}
