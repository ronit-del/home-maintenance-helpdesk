import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { apiClient } from "./api";

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export function usePushNotifications(isAuthenticated: boolean, role?: string) {
    const router = useRouter();

    useEffect(() => {
        if (!isAuthenticated || Platform.OS === "web") return;

        async function registerForPush() {
            if (!Device.isDevice) return;

            const { status: existingStatus } =
                await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== "granted") {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }
            if (finalStatus !== "granted") return;

            if (Platform.OS === "android") {
                await Notifications.setNotificationChannelAsync("default", {
                    name: "Default",
                    importance: Notifications.AndroidImportance.MAX,
                    vibrationPattern: [0, 250, 250, 250],
                });
            }

            const projectId = Constants.expoConfig?.extra?.eas?.projectId;
            const tokenData = await Notifications.getExpoPushTokenAsync({
                projectId,
            });

            await apiClient.post("/notifications/register_push_token", {
                expo_push_token: tokenData.data,
            });
        }

        registerForPush().catch(console.error);

        // Handle user tapping the notification
        const subscription = Notifications.addNotificationResponseReceivedListener(
            (response) => {
                const data = response.notification.request.content.data as {
                    request_id?: number;
                };
                if (data?.request_id) {
                    router.push(`/(resident)/requests/${data.request_id}`);
                    /* if (role === "technician") {
                              router.push(`/(technician)/jobs/${data.request_id}`);
                          } else {
                              router.push(`/(resident)/requests/${data.request_id}`);
                          } */
                }
            },
        );

        return () => subscription.remove();
    }, [isAuthenticated, role]);
}
