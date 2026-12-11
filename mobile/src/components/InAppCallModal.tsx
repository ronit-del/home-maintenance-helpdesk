import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
    RecordingPresets,
    requestRecordingPermissionsAsync,
    setAudioModeAsync,
    useAudioRecorder,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    DeviceEventEmitter,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/components/ui";
import { callService, type CallLog } from "@/services/requestService";

interface Props {
    visible: boolean;
    mode?: "outgoing" | "incoming";
    callType?: "audio" | "video";
    existingCall?: CallLog | null;
    requestId: number | null;
    recipientName: string;
    recipientId?: number | null;
    callAnsweredId?: number | null;
    callEndedId?: number | null;
    onClose: () => void;
}

export function InAppCallModal({
    visible,
    mode = "outgoing",
    callType = "audio",
    existingCall = null,
    requestId,
    recipientName,
    recipientId,
    callAnsweredId,
    callEndedId,
    onClose,
}: Props) {
    const activeType = existingCall?.call_type ?? callType;
    const isVideo = activeType === "video";

    const [callLog, setCallLog] = useState<CallLog | null>(existingCall);
    const [phase, setPhase] = useState<"ringing" | "connected" | "ending">(
        "ringing",
    );
    const [seconds, setSeconds] = useState(0);
    const [muted, setMuted] = useState(false);
    const [cameraOff, setCameraOff] = useState(false);
    const [statusLabel, setStatusLabel] = useState("Ringing…");

    const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
    const recordingRef = useRef(false);
    const endingRef = useRef(false);

    const pcRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
    const localVideoElRef = useRef<HTMLVideoElement | null>(null);
    const remoteVideoElRef = useRef<HTMLVideoElement | null>(null);

    const peerUserId =
        mode === "incoming"
            ? (existingCall?.caller_id ?? null)
            : (recipientId ?? callLog?.receiver_id ?? null);

    const cleanupMedia = useCallback(() => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((t) => t.stop());
            localStreamRef.current = null;
        }
        if (pcRef.current) {
            pcRef.current.close();
            pcRef.current = null;
        }
        if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = null;
            remoteAudioRef.current = null;
        }
    }, []);

    const setupWebRTC = useCallback(
        async (activeCallId: number, targetUid: number, isCaller: boolean) => {
            if (
                Platform.OS !== "web" ||
                typeof RTCPeerConnection === "undefined" ||
                !requestId
            ) {
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: isVideo ? { facingMode: "environment" } : false,
                });
                localStreamRef.current = stream;

                if (isVideo && localVideoElRef.current) {
                    localVideoElRef.current.srcObject = stream;
                }

                const pc = new RTCPeerConnection({
                    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
                });
                pcRef.current = pc;

                stream.getTracks().forEach((track) => pc.addTrack(track, stream));

                pc.ontrack = (ev) => {
                    const [remoteStream] = ev.streams;
                    if (!remoteStream) return;

                    if (isVideo && remoteVideoElRef.current) {
                        remoteVideoElRef.current.srcObject = remoteStream;
                    } else if (typeof document !== "undefined") {
                        const audioEl = document.createElement("audio");
                        audioEl.srcObject = remoteStream;
                        audioEl.autoplay = true;
                        remoteAudioRef.current = audioEl;
                        void audioEl.play().catch(() => { });
                    }
                };

                pc.onicecandidate = (ev) => {
                    if (ev.candidate) {
                        void callService.sendSignal(
                            requestId,
                            activeCallId,
                            targetUid,
                            "ice",
                            ev.candidate.toJSON() as Record<string, unknown>,
                        );
                    }
                };

                if (isCaller) {
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    await callService.sendSignal(
                        requestId,
                        activeCallId,
                        targetUid,
                        "offer",
                        {
                            type: offer.type,
                            sdp: offer.sdp,
                        },
                    );
                }
            } catch (err) {
                console.warn("WebRTC setup skipped:", err);
            }
        },
        [requestId, isVideo],
    );

    const startAudioRecording = useCallback(async () => {
        try {
            const permission = await requestRecordingPermissionsAsync();
            if (!permission.granted) return;

            await setAudioModeAsync({
                allowsRecording: true,
                playsInSilentMode: true,
            });

            await recorder.prepareToRecordAsync();
            recorder.record();
            recordingRef.current = true;
        } catch (error) {
            console.error("Call recording error:", error);
        }
    }, [recorder]);

    useEffect(() => {
        if (!visible || !callLog || !requestId) return;

        const sub = DeviceEventEmitter.addListener("webrtc_signal", async (sig) => {
            if (sig.call_id !== callLog.id) return;
            const pc = pcRef.current;
            if (!pc) return;

            try {
                if (sig.signal_type === "offer") {
                    await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    await callService.sendSignal(
                        requestId,
                        callLog.id,
                        sig.from_user_id,
                        "answer",
                        { type: answer.type, sdp: answer.sdp },
                    );
                } else if (sig.signal_type === "answer") {
                    await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
                } else if (sig.signal_type === "ice" && sig.payload) {
                    await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
                }
            } catch (err) {
                console.warn("WebRTC signal error:", err);
            }
        });

        return () => sub.remove();
    }, [visible, callLog, requestId]);

    useEffect(() => {
        if (!visible || !requestId) return;

        let active = true;
        setSeconds(0);
        setMuted(false);
        setCameraOff(false);
        endingRef.current = false;
        recordingRef.current = false;

        if (mode === "incoming" && existingCall) {
            setCallLog(existingCall);
            setPhase("ringing");
            setStatusLabel(`Incoming ${isVideo ? "Video" : "Voice"} Call…`);
            return;
        }

        setCallLog(null);
        setPhase("ringing");
        setStatusLabel(`Ringing (${isVideo ? "Video" : "Voice"})…`);

        (async () => {
            try {
                const created = await callService.initiate(
                    requestId,
                    recipientId,
                    activeType,
                );
                if (!active) return;
                setCallLog(created);
            } catch {
                if (active) onClose();
            }
        })();

        return () => {
            active = false;
        };
    }, [
        visible,
        mode,
        existingCall,
        requestId,
        recipientId,
        activeType,
        isVideo,
        onClose,
    ]);

    useEffect(() => {
        if (
            visible &&
            callLog &&
            callAnsweredId === callLog.id &&
            phase === "ringing"
        ) {
            setPhase("connected");
            setStatusLabel("Connected · Recorded for safety");
            void startAudioRecording();
            if (peerUserId) {
                void setupWebRTC(callLog.id, peerUserId, true);
            }
        }
    }, [
        visible,
        callLog,
        callAnsweredId,
        phase,
        peerUserId,
        startAudioRecording,
        setupWebRTC,
    ]);

    useEffect(() => {
        if (
            visible &&
            callLog &&
            callEndedId === callLog.id &&
            !endingRef.current
        ) {
            endingRef.current = true;
            const wasConnected = phase === "connected";
            setPhase("ending");

            (async () => {
                let audioUri: string | null = null;
                if (recordingRef.current) {
                    try {
                        await recorder.stop();
                        audioUri = recorder.uri ?? null;
                    } catch {
                        // Ignore
                    }
                    recordingRef.current = false;
                }
                cleanupMedia();
                await setAudioModeAsync({ allowsRecording: false }).catch(() => { });

                if (wasConnected && audioUri && requestId) {
                    await callService
                        .uploadRecording(requestId, callLog.id, audioUri)
                        .catch(() => { });
                }
                onClose();
            })();
        }
    }, [
        visible,
        callLog,
        callEndedId,
        phase,
        requestId,
        recorder,
        cleanupMedia,
        onClose,
    ]);

    useEffect(() => {
        if (!visible || phase !== "connected") return;
        const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(timer);
    }, [visible, phase]);

    const toggleMute = () => {
        const next = !muted;
        setMuted(next);
        localStreamRef.current?.getAudioTracks().forEach((t) => {
            t.enabled = !next;
        });
    };

    const toggleCamera = () => {
        const next = !cameraOff;
        setCameraOff(next);
        localStreamRef.current?.getVideoTracks().forEach((t) => {
            t.enabled = !next;
        });
    };

    const handleAnswer = async () => {
        if (!requestId || !callLog) return;
        try {
            if (peerUserId) {
                await setupWebRTC(callLog.id, peerUserId, false);
            }
            const updated = await callService.answer(requestId, callLog.id);
            setCallLog(updated);
            setPhase("connected");
            setStatusLabel("Connected · Recorded for safety");
            await startAudioRecording();
        } catch {
            cleanupMedia();
            onClose();
        }
    };

    const handleDecline = async () => {
        if (endingRef.current) return;
        endingRef.current = true;
        setPhase("ending");
        cleanupMedia();
        if (requestId && callLog) {
            await callService
                .end(requestId, callLog.id, 0, "declined")
                .catch(() => { });
        }
        onClose();
    };

    const handleHangup = async () => {
        if (endingRef.current) return;
        endingRef.current = true;
        const wasConnected = phase === "connected";
        setPhase("ending");
        setStatusLabel("Saving call recording…");

        let audioUri: string | null = null;
        if (recordingRef.current) {
            try {
                await recorder.stop();
                audioUri = recorder.uri ?? null;
            } catch {
                // Ignore
            }
            recordingRef.current = false;
        }

        cleanupMedia();

        if (requestId && callLog) {
            try {
                const finalStatus = wasConnected ? "completed" : "missed";
                await callService.end(requestId, callLog.id, seconds, finalStatus);
                if (audioUri && wasConnected) {
                    await callService.uploadRecording(requestId, callLog.id, audioUri);
                }
            } catch {
                // Best effort
            }
        }

        await setAudioModeAsync({ allowsRecording: false }).catch(() => { });
        onClose();
    };

    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");

    return (
        <Modal visible={visible} animationType="fade" onRequestClose={handleHangup}>
            <SafeAreaView style={styles.container}>
                {/* Full-screen remote video + PiP local preview when in Video Call on Web */}
                {isVideo && Platform.OS === "web" && (
                    <View style={styles.videoStage}>
                        <video
                            ref={remoteVideoElRef}
                            autoPlay
                            playsInline
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                backgroundColor: "#020617",
                            }}
                        />
                        <video
                            ref={localVideoElRef}
                            autoPlay
                            muted
                            playsInline
                            style={{
                                position: "absolute",
                                top: 76,
                                right: 16,
                                width: 112,
                                height: 156,
                                borderRadius: 14,
                                objectFit: "cover",
                                border: "2px solid rgba(255,255,255,0.25)",
                                backgroundColor: "#1E293B",
                            }}
                        />
                    </View>
                )}

                <View style={styles.topBadge}>
                    <MaterialCommunityIcons
                        name={
                            phase === "connected"
                                ? "record-rec"
                                : isVideo
                                    ? "video"
                                    : "phone-ring"
                        }
                        size={18}
                        color={phase === "connected" ? "#EF4444" : "#38BDF8"}
                    />
                    <Text style={styles.recText}>
                        {isVideo ? "VIDEO CALL" : "VOICE CALL"} ·{" "}
                        {phase === "connected"
                            ? `${mins}:${secs}`
                            : statusLabel.toUpperCase()}
                    </Text>
                </View>

                {(!isVideo || phase !== "connected") && (
                    <View style={styles.center}>
                        <View style={styles.avatarCircle}>
                            <MaterialCommunityIcons name={isVideo ? "video-account" : "account-voice"} size={52} color="#FFFFFF" />
                        </View>
                        <Text style={styles.name}>{recipientName}</Text>
                        <Text style={styles.status}>{statusLabel}</Text>
                        {phase === "connected" && (
                            <Text style={styles.timer}>
                                {mins}:{secs}
                            </Text>
                        )}
                    </View>
                )}

                {mode === "incoming" && phase === "ringing" ? (
                    <View style={styles.controls}>
                        <Pressable onPress={handleDecline} style={styles.hangupBtn}>
                            <MaterialCommunityIcons
                                name="phone-hangup"
                                size={30}
                                color="#FFFFFF"
                            />
                        </Pressable>

                        <Pressable onPress={handleAnswer} style={styles.answerBtn}>
                            <MaterialCommunityIcons
                                name={isVideo ? "video" : "phone"}
                                size={30}
                                color="#FFFFFF"
                            />
                        </Pressable>
                    </View>
                ) : (
                    <View style={styles.controls}>
                        {phase === "connected" && (
                            <Pressable
                                onPress={toggleMute}
                                style={[styles.controlBtn, muted && styles.controlActive]}
                            >
                                <MaterialCommunityIcons
                                    name={muted ? "microphone-off" : "microphone"}
                                    size={24}
                                    color="#FFFFFF"
                                />
                                <Text style={styles.controlLabel}>
                                    {muted ? "Muted" : "Mute"}
                                </Text>
                            </Pressable>
                        )}

                        {phase === "connected" && isVideo && (
                            <Pressable
                                onPress={toggleCamera}
                                style={[styles.controlBtn, cameraOff && styles.controlActive]}
                            >
                                <MaterialCommunityIcons name={cameraOff ? "video-off" : "video"} size={24} color="#FFFFFF" />
                                <Text style={styles.controlLabel}>
                                    {cameraOff ? "Cam Off" : "Camera"}
                                </Text>
                            </Pressable>
                        )}

                        <Pressable onPress={handleHangup} style={styles.hangupBtn}>
                            <MaterialCommunityIcons name="phone-hangup" size={30} color="#FFFFFF" />
                        </Pressable>
                    </View>
                )}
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

    videoStage: {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },

    topBadge: {
        zIndex: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "rgba(15,23,42,0.72)",
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 999,
    },

    recText: {
        color: "#FCA5A5",
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 0.6,
    },

    center: { zIndex: 10, alignItems: "center", gap: 12 },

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
    status: { color: "#CBD5E1", fontSize: 14 },
    timer: { color: "#38BDF8", fontSize: 30, fontWeight: "700", marginTop: 8 },
    controls: { zIndex: 10, flexDirection: "row", alignItems: "center", gap: 28 },

    controlBtn: {
        width: 66,
        height: 66,
        borderRadius: 33,
        backgroundColor: "rgba(15,23,42,0.75)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.18)",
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

    answerBtn: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: "#10B981",
        alignItems: "center",
        justifyContent: "center",
    },
});
