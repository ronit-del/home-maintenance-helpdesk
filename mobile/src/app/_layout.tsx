import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { InAppCallModal } from "@/components/InAppCallModal";
import { AuthProvider, useAuth } from "@/services/auth";
import { useLiveUpdates } from "@/services/useLiveUpdates";
import { usePushNotifications } from "@/services/usePushNotifications";

function RootNavigator() {
    const { user, sessionExpired, dismissSessionExpired } = useAuth();
    const router = useRouter();

    usePushNotifications(Boolean(user), user?.role);
    const {
        latestAlert,
        clearAlert,
        incomingCall,
        clearIncomingCall,
        callAnsweredId,
        callEndedId,
    } = useLiveUpdates(user?.id);

    const handleAlertPress = () => {
        clearAlert();
        if (user?.role === "technician") {
            router.push("/(technician)/notifications");
        } else {
            router.push("/(resident)/(tabs)/requests");
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: "slide_from_right",
                    contentStyle: { backgroundColor: "#F5F8F6" },
                }}
            />

            {latestAlert && (
                <Pressable onPress={handleAlertPress} style={styles.alertBanner}>
                    <Text style={styles.alertTitle}>{latestAlert.title}</Text>
                    <Text style={styles.alertBody}>{latestAlert.body}</Text>
                </Pressable>
            )}

            {sessionExpired && (
                <Pressable
                    onPress={dismissSessionExpired}
                    accessibilityRole="alert"
                    style={[styles.alertBanner, styles.sessionExpiredBanner]}
                >
                    <Text style={styles.alertTitle}>Session expired</Text>
                    <Text style={styles.alertBody}>
                        Please log in again to continue.
                    </Text>
                </Pressable>
            )}

            <InAppCallModal
                visible={Boolean(incomingCall)}
                mode="incoming"
                existingCall={incomingCall}
                requestId={incomingCall?.request_id ?? null}
                recipientName={
                    incomingCall
                        ? `${incomingCall.caller_name} (${incomingCall.caller_role})`
                        : "Caller"
                }
                callAnsweredId={callAnsweredId}
                callEndedId={callEndedId}
                onClose={clearIncomingCall}
            />
        </View>
    );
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

const styles = StyleSheet.create({
    alertBanner: {
        position: "absolute",
        top: 16,
        left: 16,
        right: 16,
        zIndex: 9999,
        backgroundColor: "#064E3B",
        padding: 14,
        borderRadius: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },

    sessionExpiredBanner: {
        backgroundColor: "#92400E",
    },

    alertTitle: {
        color: "#FFFFFF",
        fontWeight: "800",
        fontSize: 14,
    },

    alertBody: {
        color: "#D1FAE5",
        fontSize: 12,
        marginTop: 2,
    },
});
