import * as Icons from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { colors } from "@/components/ui";

export default function TechnicianTabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.muted,
            }}
        >
            <Tabs.Screen
                name="home"
                options={{
                    title: "Home",
                    tabBarIcon: ({ color, size }) => (
                        <Icons.MaterialCommunityIcons
                            name="home-variant"
                            size={size}
                            color={color?.toString()}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="requests"
                options={{
                    title: "Requests",
                    tabBarIcon: ({ color, size }) => (
                        <Icons.MaterialCommunityIcons
                            name="clipboard-text-outline"
                            size={size}
                            color={color?.toString()}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ color, size }) => (
                        <Icons.MaterialCommunityIcons
                            name="account-outline"
                            size={size}
                            color={color?.toString()}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
