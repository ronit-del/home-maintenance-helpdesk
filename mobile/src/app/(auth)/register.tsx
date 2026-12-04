import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ErrorText, Field, cardShadow, colors, radius } from "@/components/ui";
import { errorMessage } from "@/services";
import { useAuth } from "@/services/auth";

export default function Register() {
    const { register } = useAuth();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        setError("");
        setLoading(true);
        try {
            await register(name.trim(), email.trim(), password);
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
                <View style={styles.topHeader}>
                    <View style={styles.logoBadge}>
                        <MaterialCommunityIcons
                            name="hammer-wrench"
                            size={28}
                            color={colors.primary}
                        />
                    </View>
                    <Text style={styles.title}>Create account</Text>
                    <Text style={styles.subtitle}>
                        Report and track repairs in your home
                    </Text>
                </View>

                <ScrollView
                    style={styles.sheet}
                    contentContainerStyle={styles.sheetContent}
                    keyboardShouldPersistTaps="handled"
                >
                    <Field
                        label="Full name"
                        placeholder="e.g. James Reece"
                        value={name}
                        onChangeText={setName}
                    />
                    <Field
                        label="Email"
                        placeholder="you@example.com"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        value={email}
                        onChangeText={setEmail}
                    />
                    <Field
                        label="Password (at least 8 characters)"
                        placeholder="••••••••"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />

                    {error ? <ErrorText>{error}</ErrorText> : null}

                    <Button
                        label="Register"
                        onPress={handleRegister}
                        loading={loading}
                        disabled={
                            name.trim().length < 2 || !email.trim() || password.length < 8
                        }
                    />

                    <Link href="/login" asChild>
                        <Pressable style={{ alignItems: "center", paddingVertical: 8 }}>
                            <Text style={{ color: colors.muted, fontSize: 14 }}>
                                Already registered?{" "}
                                <Text style={{ color: colors.primary, fontWeight: "700" }}>
                                    Log in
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

    title: { fontSize: 28, fontWeight: "800", color: "#FFFFFF" },
    subtitle: { fontSize: 15, color: "#D1FAE5" },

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
