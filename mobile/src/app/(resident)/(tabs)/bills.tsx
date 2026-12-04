import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "@/components/ui";

export default function Bills() {
    return (
        <SafeAreaView
            edges={["top"]}
            style={{
                flex: 1,
                backgroundColor: colors.background,
                alignItems: "center",
                justifyContent: "center",
                padding: 32,
                gap: 12,
            }}
        >
            <MaterialCommunityIcons
                name="receipt-text"
                size={56}
                color={colors.primary}
            />
            <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>
                No bills yet
            </Text>
            <Text style={{ color: colors.muted, textAlign: "center" }}>
                Bills and payments will appear here once billing is added.
            </Text>
        </SafeAreaView>
    );
}
