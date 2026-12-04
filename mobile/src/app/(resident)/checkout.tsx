import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Field, colors, radius } from "@/components/ui";
import { useAuth } from "@/services/auth";
import { formatAddress, formatCurrency } from "@/lib/types";
import { addressService } from "@/services";

const TIME_SLOTS = [
    "09:00 AM",
    "11:00 AM",
    "01:00 PM",
    "03:00 PM",
    "05:00 PM",
    "07:00 PM",
];
const EXTRA_FEE = 49; // Platform & safety kit fee
const GST_RATE = 0.18;

function getNext7Days() {
    const days = [];
    const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ];

    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        days.push({
            iso: d.toISOString().split("T")[0],
            dayName: dayNames[d.getDay()],
            dayNum: String(d.getDate()).padStart(2, "0"),
            display: `${String(d.getDate()).padStart(2, "0")} ${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        });
    }

    return days;
}

export default function CheckoutScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const params = useLocalSearchParams<{
        categoryId: string;
        subcategoryId: string;
        quantity: string;
        addonIds: string;
        subtotal: string;
    }>();

    const days = useMemo(() => getNext7Days(), []);
    const [selectedDate, setSelectedDate] = useState(days[0].display);
    const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
    const [notes, setNotes] = useState("");
    const [contactPhone, setContactPhone] = useState(user?.phone ?? "");

    const { data: savedAddresses = [] } = useQuery({
        queryKey: ["addresses"],
        queryFn: addressService.listMine,
    });

    const [selectedAddressId, setSelectedAddressId] = useState<number | "new">("new");
    const [label, setLabel] = useState("Home");
    const [flatNumber, setFlatNumber] = useState("");
    const [buildingNumber, setBuildingNumber] = useState("");
    const [areaLocality, setAreaLocality] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("");
    const [stateName, setStateName] = useState("");
    const [country, setCountry] = useState("India");
    const [postalCode, setPostalCode] = useState("");

    useEffect(() => {
        if (savedAddresses.length > 0 && selectedAddressId === "new") {
            setSelectedAddressId(user?.address_id ?? savedAddresses[0].id);
        }
    }, [savedAddresses, user?.address_id]);

    const subtotal = parseFloat(params.subtotal || "0") || 0;
    const gstAmount = Math.round(subtotal * GST_RATE);
    const grandTotal = subtotal + gstAmount + EXTRA_FEE;

    const newAddressValid =
        areaLocality.trim().length >= 2 &&
        city.trim().length >= 2 &&
        stateName.trim().length >= 2 &&
        postalCode.trim().length >= 4;

    const canProceed =
        contactPhone.trim().length >= 8 &&
        (selectedAddressId !== "new" || newAddressValid);

    const handleProceedToPayment = () => {
        const selectedAddrObj = selectedAddressId !== "new" ? savedAddresses.find((a) => a.id === selectedAddressId) : null;

        const fetchedAddress = {
            flat_number: flatNumber,
            building_number: buildingNumber,
            area_locality: areaLocality,
            landmark,
            city,
            state: stateName,
            country,
            postal_code: postalCode,
        }

        const addressDisplay = selectedAddrObj ? formatAddress(selectedAddrObj) : formatAddress(fetchedAddress);

        const newAddressPayload =
            selectedAddressId === "new"
                ? JSON.stringify({
                    label: label.trim() || "Home",
                    flat_number: flatNumber.trim() || undefined,
                    building_number: buildingNumber.trim() || undefined,
                    area_locality: areaLocality.trim(),
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: stateName.trim(),
                    country: country.trim() || "India",
                    postal_code: postalCode.trim(),
                })
                : "";

        router.push({
            pathname: "/(resident)/payment",
            params: {
                categoryId: params.categoryId,
                subcategoryId: params.subcategoryId,
                quantity: params.quantity,
                addonIds: params.addonIds,
                scheduledDate: selectedDate,
                scheduledSlot: selectedSlot,
                notes: notes.trim() || "Standard service booking",
                contactPhone: contactPhone.trim(),
                addressId: selectedAddressId !== "new" ? String(selectedAddressId) : "",
                newAddressJson: newAddressPayload,
                addressDisplay,
                grandTotal: String(grandTotal),
            },
        });
    };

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
                <Text style={styles.headerTitle}>Schedule & Address</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* 1. Date Picker */}
                <Text style={styles.sectionTitle}>Select Date</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10 }}
                >
                    {days.map((d) => {
                        const active = selectedDate === d.display;
                        return (
                            <Pressable
                                key={d.iso}
                                onPress={() => setSelectedDate(d.display)}
                                style={[
                                    styles.datePill,
                                    active && {
                                        backgroundColor: colors.primary,
                                        borderColor: colors.primary,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.dateDay,
                                        active && { color: colors.onPrimary },
                                    ]}
                                >
                                    {d.dayName}
                                </Text>
                                <Text
                                    style={[
                                        styles.dateNum,
                                        active && { color: colors.onPrimary },
                                    ]}
                                >
                                    {d.dayNum}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {/* 2. Time Slots */}
                <Text style={styles.sectionTitle}>Choose Time Slot</Text>
                <View style={styles.slotsGrid}>
                    {TIME_SLOTS.map((slot) => {
                        const active = selectedSlot === slot;
                        return (
                            <Pressable
                                key={slot}
                                onPress={() => setSelectedSlot(slot)}
                                style={[
                                    styles.slotPill,
                                    active && {
                                        backgroundColor: colors.primary,
                                        borderColor: colors.primary,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.slotText,
                                        active && { color: colors.onPrimary },
                                    ]}
                                >
                                    {slot}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                {/* 3. Additional Instructions & Phone */}
                <Field
                    label="Additional Instructions (Notes)"
                    placeholder="Any specific instructions for the technician..."
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                />
                <Field
                    label="Contact Phone *"
                    placeholder="+91 98765 43210"
                    keyboardType="phone-pad"
                    value={contactPhone}
                    onChangeText={setContactPhone}
                />

                {/* 4. Address Selection */}
                <Text style={styles.sectionTitle}>Service Address</Text>
                {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                        <Pressable
                            key={addr.id}
                            onPress={() => setSelectedAddressId(addr.id)}
                            style={[
                                styles.addrCard,
                                active && {
                                    borderColor: colors.primary,
                                    backgroundColor: colors.soft,
                                },
                            ]}
                        >
                            <Text style={styles.addrLabel}>
                                {addr.label || "Saved Address"}
                            </Text>
                            <Text style={styles.addrText}>{formatAddress(addr)}</Text>
                        </Pressable>
                    );
                })}

                <Pressable
                    onPress={() => setSelectedAddressId("new")}
                    style={[
                        styles.addNewAddrBtn,
                        selectedAddressId === "new" && {
                            borderColor: colors.primary,
                            backgroundColor: colors.soft,
                        },
                    ]}
                >
                    <Text style={{ fontWeight: "700", color: colors.primary }}>
                        + Add New Address
                    </Text>
                </Pressable>

                {selectedAddressId === "new" && (
                    <View style={{ gap: 10 }}>
                        <Field
                            label="Label"
                            placeholder="Home / Office"
                            value={label}
                            onChangeText={setLabel}
                        />
                        <Field
                            label="Flat / House No."
                            placeholder="e.g. B-402"
                            value={flatNumber}
                            onChangeText={setFlatNumber}
                        />
                        <Field
                            label="Building / Society"
                            placeholder="e.g. Shivalik Heights"
                            value={buildingNumber}
                            onChangeText={setBuildingNumber}
                        />
                        <Field
                            label="Area / Locality *"
                            placeholder="e.g. Paldi"
                            value={areaLocality}
                            onChangeText={setAreaLocality}
                        />
                        <Field
                            label="Landmark"
                            placeholder="e.g. Near Paldi Cross Roads"
                            value={landmark}
                            onChangeText={setLandmark}
                        />
                        <Field
                            label="City *"
                            placeholder="e.g. Ahmedabad"
                            value={city}
                            onChangeText={setCity}
                        />
                        <Field
                            label="State *"
                            placeholder="e.g. Gujarat"
                            value={stateName}
                            onChangeText={setStateName}
                        />
                        <Field
                            label="Country *"
                            placeholder="India"
                            value={country}
                            onChangeText={setCountry}
                        />
                        <Field
                            label="Postal / Zip Code *"
                            placeholder="380007"
                            keyboardType="number-pad"
                            value={postalCode}
                            onChangeText={setPostalCode}
                        />
                    </View>
                )}

                {/* 5. Total Bill Summary */}
                <View style={styles.billCard}>
                    <Text style={styles.billTitle}>Bill Summary</Text>
                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>Service & Add-ons Total</Text>
                        <Text style={styles.billVal}>{formatCurrency(subtotal)}</Text>
                    </View>
                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>GST (18%)</Text>
                        <Text style={styles.billVal}>{formatCurrency(gstAmount)}</Text>
                    </View>
                    <View style={styles.billRow}>
                        <Text style={styles.billLabel}>Safety & Convenience Fee</Text>
                        <Text style={styles.billVal}>{formatCurrency(EXTRA_FEE)}</Text>
                    </View>
                    <View style={[styles.billRow, styles.billTotalRow]}>
                        <Text style={styles.billTotalLabel}>Total Payable</Text>
                        <Text style={styles.billTotalVal}>
                            {formatCurrency(grandTotal)}
                        </Text>
                    </View>
                </View>
            </ScrollView>

            {/* Sticky Bottom Pay Now Button */}
            <View style={styles.bottomBar}>
                <Pressable
                    disabled={!canProceed}
                    onPress={handleProceedToPayment}
                    style={[styles.payNowBtn, !canProceed && { opacity: 0.5 }]}
                >
                    <Text style={styles.payNowText}>
                        Pay Now ({formatCurrency(grandTotal)})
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
    scrollContent: { padding: 20, gap: 14, paddingBottom: 100 },

    sectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.text,
        marginTop: 4,
    },

    datePill: {
        width: 56,
        paddingVertical: 12,
        borderRadius: 28,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: "center",
        gap: 4,
    },

    dateDay: { fontSize: 11, fontWeight: "600", color: colors.muted },
    dateNum: { fontSize: 16, fontWeight: "700", color: colors.text },
    slotsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

    slotPill: {
        width: "31%",
        paddingVertical: 11,
        borderRadius: 999,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: "center",
    },

    slotText: { fontSize: 13, fontWeight: "600", color: colors.text },

    addrCard: {
        padding: 14,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1.5,
        borderColor: colors.border,
        gap: 4,
    },

    addrLabel: { fontSize: 14, fontWeight: "700", color: colors.text },
    addrText: { fontSize: 13, color: colors.muted },

    addNewAddrBtn: {
        padding: 12,
        borderRadius: radius.button,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        alignItems: "center",
    },

    billCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 16,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.border,
        marginTop: 6,
    },

    billTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
    billRow: { flexDirection: "row", justifyContent: "space-between" },
    billLabel: { fontSize: 14, color: colors.muted },
    billVal: { fontSize: 14, fontWeight: "600", color: colors.text },

    billTotalRow: {
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingTop: 10,
        marginTop: 4,
    },

    billTotalLabel: { fontSize: 16, fontWeight: "700", color: colors.text },
    billTotalVal: { fontSize: 18, fontWeight: "800", color: colors.primary },

    bottomBar: {
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    payNowBtn: {
        backgroundColor: colors.primary,
        paddingVertical: 15,
        borderRadius: 999,
        alignItems: "center",
    },

    payNowText: { color: colors.onPrimary, fontSize: 16, fontWeight: "700" },
});
