import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Animated, PanResponder, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BottomFadeOverlay, cardShadow, colors } from "@/components/ui";

const PILL_WIDTH = 176;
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
            {/* Top Emerald-Mint Gradient Hero */}
            <LinearGradient
                colors={["#6EE7B7", "#D1FAE5", "#FFFFFF"]}
                locations={[0, 0.68, 1]}
                style={styles.heroGradient}
            >
                <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                    <View style={styles.topBar}>
                        <View style={styles.brandRow}>
                            <View style={styles.brandLogo}>
                                <MaterialCommunityIcons
                                    name="home-heart"
                                    size={18}
                                    color={colors.primary}
                                />
                            </View>
                            <Text style={styles.brandName}>HomeCare</Text>
                        </View>

                        <Pressable
                            onPress={() => router.push("/login")}
                            style={styles.skipPill}
                        >
                            <Text style={styles.skipText}>Skip</Text>
                        </Pressable>
                    </View>

                    <View style={styles.illustrationWrap}>
                        <View style={styles.outerGlow}>
                            <View style={styles.innerAvatarCircle}>
                                <MaterialCommunityIcons
                                    name="account-wrench"
                                    size={110}
                                    color={colors.primary}
                                />
                            </View>
                        </View>
                        <BottomFadeOverlay height={84} />
                    </View>
                </SafeAreaView>
            </LinearGradient>

            {/* Bottom White Content & Green Swipe Track */}
            <View style={styles.bottomContent}>
                <View style={styles.dotsRow}>
                    <View style={styles.dotInactive} />
                    <View style={styles.dotActive} />
                    <View style={styles.dotInactive} />
                </View>

                <Text style={styles.heading}>
                    Reliable Services for a{"\n"}Happy Home
                </Text>
                <Text style={styles.subheading}>
                    Get ready for the perfect app experience. We’ll customize everything
                    to your preferences and location. Swipe right to start!
                </Text>

                <View
                    onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                    style={styles.ctaTrack}
                >
                    <Animated.View
                        {...panResponder.panHandlers}
                        style={[styles.ctaPill, { transform: [{ translateX }] }]}
                    >
                        <Text style={styles.ctaText}>Let's Get Started</Text>
                    </Animated.View>

                    <Pressable onPress={completeSlide} style={styles.trackRightHitArea}>
                        <Animated.View
                            style={[styles.arrowBadge, { opacity: arrowOpacity }]}
                        >
                            <MaterialCommunityIcons
                                name="chevron-double-right"
                                size={22}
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
        backgroundColor: colors.onPrimary,
    },

    heroGradient: { flex: 1.15 },

    topBar: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 22,
        paddingTop: 10,
    },

    brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },

    brandLogo: {
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    brandName: { fontSize: 17, fontWeight: "800", color: colors.text },

    skipPill: {
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        paddingHorizontal: 16,
        paddingVertical: 7,
        borderRadius: 12,
    },

    skipText: { fontSize: 13, fontWeight: "600", color: colors.text },

    illustrationWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
    },

    outerGlow: {
        width: 230,
        height: 230,
        borderRadius: 115,
        backgroundColor: "rgba(255, 255, 255, 0.45)",
        alignItems: "center",
        justifyContent: "center",
    },

    innerAvatarCircle: {
        width: 176,
        height: 176,
        borderRadius: 88,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        ...cardShadow,
    },

    bottomContent: {
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 26,
        paddingTop: 6,
        paddingBottom: 38,
        alignItems: "center",
        gap: 12,
    },

    dotsRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginBottom: 4,
    },

    dotInactive: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: "#CBD5E1",
    },

    dotActive: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.primary,
    },

    heading: {
        fontSize: 25,
        fontWeight: "800",
        color: colors.text,
        textAlign: "center",
        lineHeight: 32,
    },

    subheading: {
        fontSize: 13.5,
        color: colors.muted,
        textAlign: "center",
        lineHeight: 20,
        paddingHorizontal: 6,
    },

    ctaTrack: {
        marginTop: 14,
        width: "100%",
        backgroundColor: colors.primary,
        borderRadius: 999,
        padding: TRACK_PADDING,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        ...cardShadow,
        ...(Platform.OS === "web" ? ({ userSelect: "none" } as object) : {}),
    },

    ctaPill: {
        width: PILL_WIDTH,
        paddingVertical: 14,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2,
        ...(Platform.OS === "web" ? ({ cursor: "grab" } as object) : {}),
    },

    ctaText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },

    trackRightHitArea: {
        flex: 1,
        alignItems: "flex-end",
        justifyContent: "center",
        paddingRight: 4,
    },

    arrowBadge: {
        width: 48,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },
});
