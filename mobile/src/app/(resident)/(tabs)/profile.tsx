import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "@/components/design";
import { Button, colors } from "@/components/ui";
import { useAuth } from "@/services/auth";

export default function Profile() {
    const { user, logout } = useAuth();

    return (
        <SafeAreaView
            edges={["top"]}
            style={{ flex: 1, backgroundColor: colors.background }}
        >
            <View style={{ alignItems: "center", gap: 8, padding: 32 }}>
                <Avatar name={user?.name ?? ""} size={88} />
                <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text }}>
                    {user?.name}
                </Text>
                <Text style={{ color: colors.muted }}>{user?.email}</Text>
            </View>
            <View style={{ paddingHorizontal: 20 }}>
                <Button label="Log out" variant="secondary" onPress={logout} />
            </View>
        </SafeAreaView>
    );
}
