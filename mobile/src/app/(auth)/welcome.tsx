/* import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/components/ui";

export default function Welcome() {
    const router = useRouter();

    return (
        <View style={{ flex: 1, backgroundColor: colors.primary }}>
            <SafeAreaView edges={["top"]} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: 200, height: 200, alignItems: "center", justifyContent: "center" }}>
                    <View
                        style={{
                            position: "absolute", width: 200, height: 200, borderRadius: 100,
                            backgroundColor: colors.onPrimary, opacity: 0.15,
                        }}
                    />
                    <View
                        style={{
                            width: 140, height: 140, borderRadius: 70, backgroundColor: colors.card,
                            alignItems: "center", justifyContent: "center",
                        }}
                    >
                        <MaterialCommunityIcons name="hammer-wrench" size={72} color={colors.primary} />
                    </View>
                </View>
            </SafeAreaView>

            <View
                style={{
                    backgroundColor: colors.dark, borderTopLeftRadius: 36, borderTopRightRadius: 36,
                    padding: 28, paddingBottom: 40, gap: 12,
                }}
            >
                <Text style={{ color: colors.onPrimary, fontSize: 26, fontWeight: "700", textAlign: "center" }}>
                    Home repairs, handled in one place
                </Text>
                <Text style={{ color: colors.soft, fontSize: 15, textAlign: "center", lineHeight: 22 }}>
                    Report a problem, track the repair and confirm it is fixed.
                </Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Get started"
                    onPress={() => router.push("/login")}
                    style={{
                        marginTop: 12, backgroundColor: colors.card, borderRadius: 999, padding: 6,
                        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
                    }}
                >
                    <View style={{ backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14 }}>
                        <Text style={{ color: colors.onPrimary, fontWeight: "700", fontSize: 16 }}>Get Started</Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-double-right" size={28} color={colors.primary}
                        style={{ marginRight: 16 }} />
                </Pressable>
            </View>
        </View>
    );
} */

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius } from "@/components/ui";

// Optional: if you add a transparent PNG illustration to mobile/assets/images/welcome-hero.png,
// uncomment the line below and pass `heroImage={require("../../../assets/images/welcome-hero.png")}`
// const HERO_IMAGE = require("../../../assets/images/welcome-hero.png");

export default function Welcome() {
    const router = useRouter();

    return (
        <View style={styles.container}>
            {/* Top Hero Section */}
            <SafeAreaView edges={["top"]} style={styles.heroSection}>
                {/* Decorative background rings */}
                <View style={styles.outerRing}>
                    <View style={styles.innerCircle}>
                        {/* Replace this icon block with <Image source={HERO_IMAGE} style={styles.heroImage} resizeMode="contain" /> once you add your PNG */}
                        <MaterialCommunityIcons
                            name="home-heart"
                            size={96}
                            color={colors.primary}
                        />
                    </View>
                </View>
            </SafeAreaView>

            {/* Bottom Dark Rounded Sheet */}
            <View style={styles.bottomSheet}>
                <Text style={styles.heading}>
                    Home Maintenance{"\n"}at Your Fingertips
                </Text>
                <Text style={styles.subheading}>
                    Report plumbing, electrical, and repair issues in seconds and track your technician in real time.
                </Text>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Get Started"
                    onPress={() => router.push("/login")}
                    style={({ pressed }) => [
                        styles.ctaContainer,
                        pressed && { opacity: 0.92 },
                    ]}
                >
                    <View style={styles.ctaPill}>
                        <Text style={styles.ctaText}>Get Started</Text>
                    </View>
                    <MaterialCommunityIcons
                        name="chevron-double-right"
                        size={26}
                        color={colors.primary}
                        style={styles.ctaArrow}
                    />
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.primary,
    },
    heroSection: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
    },
    outerRing: {
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: "rgba(255, 255, 255, 0.14)",
        alignItems: "center",
        justifyContent: "center",
    },
    innerCircle: {
        width: 176,
        height: 176,
        borderRadius: 88,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    heroImage: {
        width: 220,
        height: 260,
    },
    bottomSheet: {
        backgroundColor: colors.dark,
        borderTopLeftRadius: radius.sheet,
        borderTopRightRadius: radius.sheet,
        paddingHorizontal: 28,
        paddingTop: 32,
        paddingBottom: 42,
        gap: 14,
    },
    heading: {
        color: colors.onPrimary,
        fontSize: 26,
        fontWeight: "700",
        textAlign: "center",
        lineHeight: 33,
    },
    subheading: {
        color: colors.soft,
        fontSize: 14,
        textAlign: "center",
        lineHeight: 21,
        paddingHorizontal: 8,
    },
    ctaContainer: {
        marginTop: 14,
        backgroundColor: colors.card,
        borderRadius: 999,
        padding: 6,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    ctaPill: {
        backgroundColor: colors.primary,
        borderRadius: 999,
        paddingHorizontal: 32,
        paddingVertical: 14,
    },
    ctaText: {
        color: colors.onPrimary,
        fontSize: 16,
        fontWeight: "700",
    },
    ctaArrow: {
        marginRight: 18,
    },
});