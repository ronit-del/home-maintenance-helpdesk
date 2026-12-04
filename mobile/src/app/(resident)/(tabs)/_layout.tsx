import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IconName } from "@/components/design";
import { colors } from "@/components/ui";

function tab(title: string, icon: IconName) {
    return {
        title,
        tabBarAccessibilityLabel: title,
        tabBarIcon: ({ focused }: { focused: boolean }) => (
            <View
                style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: focused ? colors.primary : "transparent",
                }}
            >
                <MaterialCommunityIcons
                    name={icon}
                    size={24}
                    color={focused ? colors.onPrimary : colors.muted}
                />
            </View>
        ),
    };
}

export default function TabsLayout() {
    const insets = useSafeAreaInsets();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    position: "absolute",
                    left: 24,
                    right: 24,
                    bottom: Math.max(insets.bottom, 12),
                    height: 64,
                    paddingBottom: 0, // Removes React Navigation's default bottom inset padding
                    paddingTop: 0,
                    borderRadius: 32,
                    backgroundColor: colors.card,
                    borderTopWidth: 0,
                    elevation: 10,
                    shadowColor: "#000",
                    shadowOpacity: 0.12,
                    shadowRadius: 12,
                    shadowOffset: { width: 0, height: 4 },
                },

                tabBarItemStyle: {
                    height: 64, // Matches the bar height so the icon centers vertically
                    paddingVertical: 0,
                    alignItems: "center",
                    justifyContent: "center",
                },

                tabBarIconStyle: {
                    flex: 1,
                    width: "100%",
                    marginTop: 0,
                    marginBottom: 0,
                },
            }}
        >
            <Tabs.Screen name="home" options={tab("Home", "home-variant")} />
            <Tabs.Screen
                name="requests"
                options={tab("Requests", "clipboard-text")}
            />
            <Tabs.Screen name="bills" options={tab("Bills", "receipt-text")} />
            <Tabs.Screen name="profile" options={tab("Profile", "account")} />
        </Tabs>
    );
}
