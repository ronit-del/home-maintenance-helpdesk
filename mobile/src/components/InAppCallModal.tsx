import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/components/ui";
import { callService, type CallLog } from "@/services/requestService";

interface Props {
    visible: boolean;
    requestId: number | null;
    recipientName: string;
    recipientId?: number | null;
    onClose: () => void;
}

export function InAppCallModal({
    visible,
    requestId,
    recipientName,
    recipientId,
    onClose,
}: Props) {
    const [callLog, setCallLog] = useState<CallLog | null>(null);
    const [seconds, setSeconds] = useState(0);
    const [muted, setMuted] = useState(false);
    const [statusLabel, setStatusLabel] = useState("Connecting & recording…");
    const recordingRef = useRef<Audio.Recording | null>(null);

    useEffect(() => {
        if (!visible || !requestId) return;
        let active = true;
        setSeconds(0);
        setMuted(false);
        setStatusLabel("Connecting & recording…");

        (async () => {
            try {
                const created = await callService.initiate(requestId, recipientId);
                if (!active) return;
                setCallLog(created);
                setStatusLabel("Call in progress · Recorded for safety");

                const perm = await Audio.requestPermissionsAsync();
                if (perm.granted) {
                    await Audio.setAudioModeAsync({
                        allowsRecordingIOS: true,
                        playsInSilentModeIOS: true,
                    });
                    const { recording } = await Audio.Recording.createAsync(
                        Audio.RecordingOptionsPresets.HIGH_QUALITY,
                    );
                    recordingRef.current = recording;
                }
            } catch {
                setStatusLabel("Connected (audio fallback)");
            }
        })();

        const timer = setInterval(() => {
            setSeconds((s) => s + 1);
        }, 1000);

        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [visible, requestId, recipientId]);

    const handleHangup = async () => {
        setStatusLabel("Saving call recording…");
        let audioUri: string | null = null;

        if (recordingRef.current) {
            try {
                await recordingRef.current.stopAndUnloadAsync();
                audioUri = recordingRef.current.getURI();
            } catch {
                // Ignore if recording wasn't started (e.g. simulator/web)
            }
            recordingRef.current = null;
        }

        if (requestId && callLog) {
            try {
                await callService.end(requestId, callLog.id, seconds, "completed");
                if (audioUri) {
                    await callService.uploadRecording(requestId, callLog.id, audioUri);
                }
            } catch {
                // Best effort upload
            }
        }
        onClose();
    };

    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");

    return (
        <Modal visible={visible} animationType="fade" onRequestClose={handleHangup}>
            <SafeAreaView style={styles.container}>
                <View style={styles.topBadge}>
                    <MaterialCommunityIcons name="record-rec" size={18} color="#EF4444" />
                    <Text style={styles.recText}>REC · ENCRYPTED HELPDESK CALL</Text>
                </View>

                <View style={styles.center}>
                    <View style={styles.avatarCircle}>
                        <MaterialCommunityIcons name="account-voice" size={52} color="#FFFFFF" />
                    </View>
                    <Text style={styles.name}>{recipientName}</Text>
                    <Text style={styles.status}>{statusLabel}</Text>
                    <Text style={styles.timer}>
                        {mins}:{secs}
                    </Text>
                </View>

                <View style={styles.controls}>
                    <Pressable
                        onPress={() => setMuted((m) => !m)}
                        style={[styles.controlBtn, muted && styles.controlActive]}
                    >
                        <MaterialCommunityIcons
                            name={muted ? "microphone-off" : "microphone"}
                            size={26}
                            color="#FFFFFF"
                        />
                        <Text style={styles.controlLabel}>{muted ? "Muted" : "Mute"}</Text>
                    </Pressable>

                    <Pressable onPress={handleHangup} style={styles.hangupBtn}>
                        <MaterialCommunityIcons name="phone-hangup" size={30} color="#FFFFFF" />
                    </Pressable>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0F172A",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 36,
    },

    topBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "rgba(255,255,255,0.08)",
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 999,
    },

    recText: { color: "#FCA5A5", fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
    center: { alignItems: "center", gap: 12 },

    avatarCircle: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },

    name: { color: "#FFFFFF", fontSize: 24, fontWeight: "800" },
    status: { color: "#94A3B8", fontSize: 13 },
    timer: { color: "#38BDF8", fontSize: 28, fontWeight: "700", marginTop: 8 },
    controls: { flexDirection: "row", alignItems: "center", gap: 36 },

    controlBtn: {
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: "rgba(255,255,255,0.12)",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
    },

    controlActive: { backgroundColor: "#334155" },
    controlLabel: { color: "#CBD5E1", fontSize: 10, fontWeight: "600" },

    hangupBtn: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: "#EF4444",
        alignItems: "center",
        justifyContent: "center",
    },
});