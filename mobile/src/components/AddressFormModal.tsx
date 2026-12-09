import * as Icons from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    Button,
    ErrorText,
    Field,
    cardShadow,
    colors,
    radius,
} from "@/components/ui";
import type { Address, AddressInput } from "@/lib/types";

interface Props {
    visible: boolean;
    initialAddress?: Address | null;
    loading?: boolean;
    error?: string | null;
    onClose: () => void;
    onSubmit: (payload: AddressInput) => void;
}

export function AddressFormModal({
    visible,
    initialAddress,
    loading = false,
    error = null,
    onClose,
    onSubmit,
}: Props) {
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
        if (initialAddress) {
            setLabel(initialAddress.label || "Home");
            setFlatNumber(initialAddress.flat_number || "");
            setBuildingNumber(initialAddress.building_number || "");
            setAreaLocality(initialAddress.area_locality || "");
            setLandmark(initialAddress.landmark || "");
            setCity(initialAddress.city || "");
            setStateName(initialAddress.state || "");
            setCountry(initialAddress.country || "India");
            setPostalCode(initialAddress.postal_code || "");
        } else {
            setLabel("Home");
            setFlatNumber("");
            setBuildingNumber("");
            setAreaLocality("");
            setLandmark("");
            setCity("");
            setStateName("");
            setCountry("India");
            setPostalCode("");
        }
    }, [initialAddress, visible]);

    const isValid =
        areaLocality.trim().length >= 2 &&
        city.trim().length >= 2 &&
        stateName.trim().length >= 2 &&
        country.trim().length >= 2 &&
        postalCode.trim().length >= 4;

    const handleSave = () => {
        onSubmit({
            label: label.trim() || "Home",
            flat_number: flatNumber.trim() || null,
            building_number: buildingNumber.trim() || null,
            area_locality: areaLocality.trim(),
            landmark: landmark.trim() || null,
            city: city.trim(),
            state: stateName.trim(),
            country: country.trim() || "India",
            postal_code: postalCode.trim(),
        });
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.closeBtn}>
                        <Icons.MaterialCommunityIcons
                            name="close"
                            size={20}
                            color={colors.text}
                        />
                    </Pressable>
                    <Text style={styles.headerTitle}>
                        {initialAddress ? "Edit Address" : "Add New Address"}
                    </Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView
                    contentContainerStyle={styles.formContent}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Quick Label Pills */}
                    <View style={{ flexDirection: "row", gap: 8 }}>
                        {["Home", "Office", "Other"].map((preset) => {
                            const active = label === preset;
                            return (
                                <Pressable
                                    key={preset}
                                    onPress={() => setLabel(preset)}
                                    style={[
                                        styles.labelPill,
                                        active && {
                                            backgroundColor: colors.primary,
                                            borderColor: colors.primary,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={{
                                            fontWeight: "600",
                                            color: active ? colors.onPrimary : colors.text,
                                        }}
                                    >
                                        {preset}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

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
                        label="Landmark (Optional)"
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
                        placeholder="e.g. 380007"
                        keyboardType="number-pad"
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />

                    {error ? <ErrorText>{error}</ErrorText> : null}

                    <Button
                        label={initialAddress ? "Save Changes" : "Save Address"}
                        onPress={handleSave}
                        loading={loading}
                        disabled={!isValid}
                    />
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },

    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.card,
    },

    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.soft,
        alignItems: "center",
        justifyContent: "center",
    },

    headerTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    formContent: { padding: 20, gap: 14, paddingBottom: 40 },

    labelPill: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },
});
