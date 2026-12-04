import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorText, Field, colors, radius } from "@/components/ui";
import { formatCurrency } from "@/lib/types";
import { errorMessage, requestService } from "@/services";

const PAYMENT_METHODS = [
    { id: "UPI", label: "UPI (GPay / PhonePe / Paytm)", icon: "qrcode-scan" },
    { id: "Card", label: "Credit / Debit Card", icon: "credit-card-outline" },
    { id: "NetBanking", label: "Net Banking", icon: "bank-outline" },
    { id: "Cash", label: "Pay After Service", icon: "cash" },
];

export default function PaymentScreen() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const params = useLocalSearchParams<{
        categoryId: string;
        subcategoryId: string;
        quantity: string;
        addonIds: string;
        scheduledDate: string;
        scheduledSlot: string;
        notes: string;
        contactPhone: string;
        addressId: string;
        newAddressJson: string;
        addressDisplay: string;
        grandTotal: string;
    }>();

    const [selectedMethod, setSelectedMethod] = useState<string>("UPI");
    const [upiId, setUpiId] = useState("");
    const [cardNumber, setCardNumber] = useState("");

    const confirmBooking = useMutation({
        mutationFn: () => {
            const addonIds = params.addonIds ? params.addonIds.split(",").filter(Boolean).map(Number) : [];

            return requestService.create({
                title: `Service Booking (${params.scheduledDate})`,
                description: `${params.notes} | Slot: ${params.scheduledDate} at ${params.scheduledSlot}`,
                category_id: Number(params.categoryId),
                subcategory_id: params.subcategoryId ? Number(params.subcategoryId) : null,
                quantity: Number(params.quantity) || 1,
                addon_ids: addonIds,
                contact_phone: params.contactPhone,
                scheduled_date: params.scheduledDate,
                scheduled_slot: params.scheduledSlot,
                payment_method: selectedMethod,
                ...(params.addressId ? { address_id: Number(params.addressId) } : { address: JSON.parse(params.newAddressJson) }),
            });
        },

        onSuccess: async (created) => {
            await queryClient.invalidateQueries({ queryKey: ["requests"] });
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });

            router.replace({
                pathname: "/(resident)/booking-confirmed",
                params: {
                    bookingId: String(created.id),
                    serviceName: created.subcategory?.name || created.category.name,
                    scheduledDate: params.scheduledDate,
                    scheduledSlot: params.scheduledSlot,
                    addressDisplay: params.addressDisplay,
                    grandTotal: params.grandTotal,
                    paymentMethod: selectedMethod,
                },
            });
        },
    });

    return (
        <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
            <View style={styles.topBar}>
                <Pressable onPress={() => router.back()} style={styles.roundBtn}>
                    <MaterialCommunityIcons
                        name="arrow-left"
                        size={20}
                        color={colors.text}
                    />
                </Pressable>
                <Text style={styles.headerTitle}>Payment</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.amountBanner}>
                    <Text style={{ fontSize: 13, color: colors.softText }}>
                        Amount to Pay
                    </Text>
                    <Text
                        style={{ fontSize: 28, fontWeight: "800", color: colors.primary }}
                    >
                        {formatCurrency(params.grandTotal || "0")}
                    </Text>
                </View>

                <Text style={styles.sectionTitle}>Select Payment Method</Text>
                {PAYMENT_METHODS.map((m) => {
                    const active = selectedMethod === m.id;
                    return (
                        <Pressable
                            key={m.id}
                            onPress={() => setSelectedMethod(m.id)}
                            style={[
                                styles.methodCard,
                                active && {
                                    borderColor: colors.primary,
                                    backgroundColor: colors.soft,
                                },
                            ]}
                        >
                            <MaterialCommunityIcons
                                name={m.icon as any}
                                size={24}
                                color={colors.primary}
                            />
                            <Text style={styles.methodLabel}>{m.label}</Text>
                            <MaterialCommunityIcons
                                name={active ? "radiobox-marked" : "radiobox-blank"}
                                size={22}
                                color={active ? colors.primary : colors.muted}
                            />
                        </Pressable>
                    );
                })}

                {/* Selected Payment Gateway Details */}
                {selectedMethod === "UPI" && (
                    <Field
                        label="Enter UPI ID"
                        placeholder="yourname@okicici"
                        value={upiId}
                        onChangeText={setUpiId}
                    />
                )}
                {selectedMethod === "Card" && (
                    <Field
                        label="Card Number"
                        placeholder="4242 •••• •••• 4242"
                        keyboardType="number-pad"
                        value={cardNumber}
                        onChangeText={setCardNumber}
                    />
                )}

                {confirmBooking.error && (
                    <ErrorText>{errorMessage(confirmBooking.error)}</ErrorText>
                )}
            </ScrollView>

            <View style={styles.bottomBar}>
                <Pressable
                    disabled={confirmBooking.isPending}
                    onPress={() => confirmBooking.mutate()}
                    style={[
                        styles.confirmBtn,
                        confirmBooking.isPending && { opacity: 0.6 },
                    ]}
                >
                    <Text style={styles.confirmText}>
                        {confirmBooking.isPending
                            ? "Confirming Payment..."
                            : `Confirm & Pay ${formatCurrency(params.grandTotal || "0")}`}
                    </Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },

    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
    },

    roundBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
    },

    headerTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
    scrollContent: { padding: 20, gap: 14 },

    amountBanner: {
        backgroundColor: colors.soft,
        borderRadius: radius.card,
        padding: 20,
        alignItems: "center",
        gap: 4,
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.text,
        marginTop: 6,
    },

    methodCard: {
        flexDirection: "row",
        alignItems: "center",
        padding: 16,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1.5,
        borderColor: colors.border,
        gap: 12,
    },

    methodLabel: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.text },

    bottomBar: {
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    confirmBtn: {
        backgroundColor: colors.primary,
        paddingVertical: 15,
        borderRadius: 999,
        alignItems: "center",
    },

    confirmText: { color: colors.onPrimary, fontSize: 16, fontWeight: "700" },
});
