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
import { useRef, useState } from "react";
import {
    Animated,
    PanResponder,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius } from "@/components/ui";

const PILL_WIDTH = 164;
const TRACK_PADDING = 6;

export default function Welcome() {
    const router = useRouter();
    const [trackWidth, setTrackWidth] = useState(0);
    const maxSlide = Math.max(0, trackWidth - PILL_WIDTH - TRACK_PADDING * 2);

    const maxSlideRef = useRef(0);
    maxSlideRef.current = maxSlide;

    const translateX = useRef(new Animated.Value(0)).current;
    const isNavigating = useRef(false);

    const completeSlide = () => {
        if (isNavigating.current) return;
        isNavigating.current = true;

        Animated.timing(translateX, {
            toValue: maxSlideRef.current,
            duration: 240,
            useNativeDriver: false,
        }).start(() => {
            router.push("/login");
            setTimeout(() => {
                translateX.setValue(0);
                isNavigating.current = false;
            }, 400);
        });
    };

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onPanResponderMove: (_, gesture) => {
                if (isNavigating.current) return;
                const clamped = Math.max(0, Math.min(gesture.dx, maxSlideRef.current));
                translateX.setValue(clamped);
            },
            onPanResponderRelease: (_, gesture) => {
                if (isNavigating.current) return;
                const limit = maxSlideRef.current;
                const isClickOrTap = Math.abs(gesture.dx) < 8 && Math.abs(gesture.dy) < 8;

                if (isClickOrTap || (limit > 0 && gesture.dx >= limit * 0.55)) {
                    completeSlide();
                } else {
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: false,
                        bounciness: 6,
                    }).start();
                }
            },
        }),
    ).current;

    const arrowOpacity =
        maxSlide > 0
            ? translateX.interpolate({
                inputRange: [0, maxSlide * 0.6],
                outputRange: [1, 0],
                extrapolate: "clamp",
            })
            : 1;

    return (
        <View style={styles.container}>
            {/* Top Hero Section */}
            <SafeAreaView edges={["top"]} style={styles.heroSection}>
                <View style={styles.outerRing}>
                    <View style={styles.innerCircle}>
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

                {/* Swipe / Click CTA Track */}
                <View
                    onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                    style={styles.ctaContainer}
                >
                    <Animated.View
                        {...panResponder.panHandlers}
                        style={[
                            styles.ctaPill,
                            { transform: [{ translateX }] },
                        ]}
                    >
                        <Text style={styles.ctaText}>Get Started</Text>
                    </Animated.View>

                    <Pressable
                        onPress={completeSlide}
                        accessibilityRole="button"
                        accessibilityLabel="Get Started"
                        style={styles.trackRightHitArea}
                    >
                        <Animated.View style={{ opacity: arrowOpacity }}>
                            <MaterialCommunityIcons
                                name="chevron-double-right"
                                size={26}
                                color={colors.primary}
                            />
                        </Animated.View>
                    </Pressable>
                </View>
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
        padding: TRACK_PADDING,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        overflow: "hidden",
        ...(Platform.OS === "web" ? ({ userSelect: "none" } as object) : {}),
    },
    ctaPill: {
        width: PILL_WIDTH,
        backgroundColor: colors.primary,
        borderRadius: 999,
        paddingVertical: 14,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2,
        ...(Platform.OS === "web" ? ({ cursor: "grab" } as object) : {}),
    },
    ctaText: {
        color: colors.onPrimary,
        fontSize: 16,
        fontWeight: "700",
    },
    trackRightHitArea: {
        flex: 1,
        alignItems: "flex-end",
        justifyContent: "center",
        paddingRight: 18,
        paddingVertical: 10,
    },
});