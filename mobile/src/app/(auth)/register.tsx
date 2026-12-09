import * as Icons from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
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
import type { AddressInput } from "@/lib/types";
import { errorMessage } from "@/services";
import { useAuth } from "@/services/auth";

export default function Register() {
    const { register } = useAuth();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [addAddress, setAddAddress] = useState(false);
    const [flatNumber, setFlatNumber] = useState("");
    const [buildingNumber, setBuildingNumber] = useState("");
    const [areaLocality, setAreaLocality] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("");
    const [stateName, setStateName] = useState("");
    const [postalCode, setPostalCode] = useState("");
    const [country, setCountry] = useState("India");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const addressIsValid =
        areaLocality.trim().length >= 2 &&
        city.trim().length >= 2 &&
        stateName.trim().length >= 2 &&
        postalCode.trim().length >= 4 &&
        country.trim().length >= 2;

    const handleRegister = async () => {
        setError("");
        setLoading(true);
        try {
            const address: AddressInput | undefined = addAddress
                ? {
                    label: "Home",
                    flat_number: flatNumber.trim() || undefined,
                    building_number: buildingNumber.trim() || undefined,
                    area_locality: areaLocality.trim(),
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: stateName.trim(),
                    postal_code: postalCode.trim(),
                    country: country.trim(),
                }
                : undefined;
            await register(name.trim(), email.trim(), password, address);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient
            colors={[colors.primaryDark, colors.primary, "#27856B"]}
            locations={[0, 0.45, 1]}
            style={{ flex: 1 }}
        >
            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <View style={styles.topHeader}>
                    <View style={styles.logoBadge}>
                        <Icons.MaterialCommunityIcons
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

                    <View style={styles.addressSection}>
                        <View style={styles.addressHeading}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.addressTitle}>Home address</Text>
                                <Text style={styles.addressHint}>
                                    Optional — you can add this later
                                </Text>
                            </View>
                            <Pressable
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked: addAddress }}
                                onPress={() => setAddAddress((enabled) => !enabled)}
                                style={[
                                    styles.addressToggle,
                                    addAddress && styles.addressToggleActive,
                                ]}
                            >
                                <Icons.MaterialCommunityIcons
                                    name={addAddress ? "check" : "plus"}
                                    size={18}
                                    color={addAddress ? colors.onPrimary : colors.primary}
                                />
                                <Text
                                    style={[
                                        styles.addressToggleText,
                                        addAddress && styles.addressToggleTextActive,
                                    ]}
                                >
                                    {addAddress ? "Added" : "Add address"}
                                </Text>
                            </Pressable>
                        </View>
                        {addAddress && (
                            <View style={styles.addressFields}>
                                <Field
                                    label="Flat / house number"
                                    placeholder="e.g. 102"
                                    value={flatNumber}
                                    onChangeText={setFlatNumber}
                                />
                                <Field
                                    label="Building / society"
                                    placeholder="e.g. Green Heights"
                                    value={buildingNumber}
                                    onChangeText={setBuildingNumber}
                                />
                                <Field
                                    label="Area / locality"
                                    placeholder="e.g. Paldi"
                                    value={areaLocality}
                                    onChangeText={setAreaLocality}
                                />
                                <Field
                                    label="Landmark"
                                    placeholder="Nearby landmark"
                                    value={landmark}
                                    onChangeText={setLandmark}
                                />
                                <Field
                                    label="City"
                                    placeholder="e.g. Ahmedabad"
                                    value={city}
                                    onChangeText={setCity}
                                />
                                <Field
                                    label="State"
                                    placeholder="e.g. Gujarat"
                                    value={stateName}
                                    onChangeText={setStateName}
                                />
                                <Field
                                    label="Postal code"
                                    placeholder="e.g. 380007"
                                    keyboardType="number-pad"
                                    value={postalCode}
                                    onChangeText={setPostalCode}
                                />
                                <Field
                                    label="Country"
                                    value={country}
                                    onChangeText={setCountry}
                                />
                            </View>
                        )}
                    </View>

                    {error ? <ErrorText>{error}</ErrorText> : null}

                    <Button
                        label="Register"
                        onPress={handleRegister}
                        loading={loading}
                        disabled={
                            name.trim().length < 2 ||
                            !email.trim() ||
                            password.length < 8 ||
                            (addAddress && !addressIsValid)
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

    addressSection: {
        gap: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.card,
        backgroundColor: colors.card,
    },

    addressHeading: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },

    addressTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    addressHint: { color: colors.muted, fontSize: 12, marginTop: 3 },

    addressToggle: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },

    addressToggleActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },

    addressToggleText: { color: colors.primary, fontSize: 12, fontWeight: "600" },
    addressToggleTextActive: { color: colors.onPrimary },
    addressFields: { gap: 14 },
});
