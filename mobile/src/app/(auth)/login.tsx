import * as Icons from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    Button,
    ErrorText,
    Field,
    cardShadow,
    colors,
    radius,
} from "@/components/ui";
import { errorMessage } from "@/services";
import { useAuth } from "@/services/auth";

export default function Login() {
    const router = useRouter();
    const { user, ready, login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (ready && user) {
        if (user.role === "technician") {
            return <Redirect href="/(technician)/(tabs)/home" />;
        }
        return <Redirect href="/(resident)/(tabs)/home" />;
    }

    const handleLogin = async () => {
        setError("");
        setLoading(true);
        try {
            await login(email.trim(), password);
            router.replace("/");
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient
            colors={["#064E3B", "#0B6E4F", "#10B981"]}
            locations={[0, 0.45, 1]}
            style={{ flex: 1 }}
        >
            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                {/* Top Brand Header */}
                <View style={styles.topHeader}>
                    <View style={styles.logoBadge}>
                        <Icons.MaterialCommunityIcons
                            name="hammer-wrench"
                            size={28}
                            color={colors.primary}
                        />
                    </View>
                    <Text style={styles.title}>Welcome back</Text>
                    <Text style={styles.subtitle}>Log in to track your repairs</Text>
                </View>

                <ScrollView
                    style={styles.sheet}
                    contentContainerStyle={styles.sheetContent}
                    keyboardShouldPersistTaps="handled"
                >
                    <Field
                        label="Email"
                        placeholder="you@example.com"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        value={email}
                        onChangeText={setEmail}
                    />
                    <Field
                        label="Password"
                        placeholder="••••••••"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />

                    {error ? <ErrorText>{error}</ErrorText> : null}

                    <Button
                        label="Log in"
                        onPress={handleLogin}
                        loading={loading}
                        disabled={!email.trim() || !password}
                    />

                    <Link href="/(auth)/register" asChild>
                        <Pressable style={{ alignItems: "center", paddingVertical: 8 }}>
                            <Text style={{ color: colors.muted, fontSize: 14 }}>
                                No account?{" "}
                                <Text style={{ color: colors.primary, fontWeight: "700" }}>
                                    Register
                                </Text>
                            </Text>
                        </Pressable>
                    </Link>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    topHeader: {
        paddingHorizontal: 26,
        paddingTop: 24,
        paddingBottom: 32,
        gap: 10,
    },

    logoBadge: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 6,
        ...cardShadow,
    },

    title: {
        fontSize: 30,
        fontWeight: "800",
        letterSpacing: -0.5,
        color: "#FFFFFF",
    },
    subtitle: { fontSize: 14, color: "#D8EEE4" },

    sheet: {
        flex: 1,
        backgroundColor: colors.background,
        borderTopLeftRadius: radius.sheet,
        borderTopRightRadius: radius.sheet,
    },

    sheetContent: {
        padding: 26,
        paddingTop: 32,
        gap: 18,
    },
});
