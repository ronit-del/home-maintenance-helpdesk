import * as Icons from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
    useAnimatedStyle,
    withSpring,
} from "react-native-reanimated";
import type { IconName } from "@/components/design";
import { colors } from "@/components/ui";

function TabIcon({ name, focused }: { name: IconName; focused: boolean }) {
    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            {
                scale: withSpring(focused ? 1 : 0.94, { damping: 16, stiffness: 260 }),
            },
        ],
    }));

    return (
        <Animated.View
            style={[
                styles.iconWrap,
                { backgroundColor: focused ? colors.primary : "transparent" },
                animatedStyle,
            ]}
        >
            <Icons.MaterialCommunityIcons
                name={name}
                size={21}
                color={focused ? colors.onPrimary : colors.muted}
            />
        </Animated.View>
    );
}

function tab(title: string, icon: IconName) {
    return {
        title,
        tabBarAccessibilityLabel: title,
        tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon name={icon} focused={focused} />
        ),
    };
}

export default function TabsLayout() {
    const insets = useSafeAreaInsets();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.muted,
                tabBarLabelStyle: styles.label,
                tabBarStyle: {
                    position: "absolute",
                    left: 20,
                    right: 20,
                    bottom: Math.max(insets.bottom, 12),
                    height: 72,
                    paddingBottom: 5,
                    paddingTop: 6,
                    borderRadius: 24,
                    backgroundColor: colors.card,
                    borderTopWidth: 0,
                    elevation: 8,
                    shadowColor: "#183F32",
                    shadowOpacity: 0.1,
                    shadowRadius: 18,
                    shadowOffset: { width: 0, height: 6 },
                },
                tabBarItemStyle: {
                    height: 62,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 2,
                },
            }}
        >
            <Tabs.Screen name="home" options={tab("Home", "home-variant")} />
            <Tabs.Screen
                name="requests"
                options={tab("Requests", "clipboard-text-outline")}
            />
            <Tabs.Screen
                name="bills"
                options={tab("Bills", "receipt-text-outline")}
            />
            <Tabs.Screen name="profile" options={tab("Profile", "account-outline")} />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    iconWrap: {
        width: 38,
        height: 32,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },

    label: {
        fontSize: 10,
        lineHeight: 13,
        fontWeight: "700",
        marginTop: 1,
    },
});
