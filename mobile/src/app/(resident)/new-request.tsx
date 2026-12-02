import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Body, Button, ErrorText, Field, Screen, colors, radius } from "@/components/ui";
import { useAuth } from "@/services/auth";
import { formatAddress, type Category } from "@/lib/types";
import { addressService, errorMessage, requestService } from "@/services";

const categories: Category[] = [
    "plumbing", "electrical", "carpentry", "appliance", "cleaning", "other",
];

export default function NewRequest() {
    const router = useRouter();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const params = useLocalSearchParams<{ category?: string }>();

    const { data: savedAddresses = [] } = useQuery({
        queryKey: ["addresses"],
        queryFn: addressService.listMine,
    });

    const [selectedAddressId, setSelectedAddressId] = useState<number | "new">("new");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [contactPhone, setContactPhone] = useState(user?.phone ?? "");

    // New address fields
    const [label, setLabel] = useState("Home");
    const [flatNumber, setFlatNumber] = useState("");
    const [buildingNumber, setBuildingNumber] = useState("");
    const [areaLocality, setAreaLocality] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("");
    const [stateName, setStateName] = useState("");
    const [country, setCountry] = useState("India");
    const [postalCode, setPostalCode] = useState("");

    const [category, setCategory] = useState<Category | null>(
        categories.includes(params.category as Category) ? (params.category as Category) : null,
    );

    useEffect(() => {
        if (savedAddresses.length > 0 && selectedAddressId === "new") {
            setSelectedAddressId(user?.address_id ?? savedAddresses[0].id);
        }
    }, [savedAddresses, user?.address_id]);

    const create = useMutation({
        mutationFn: () => {
            const base = {
                title: title.trim(),
                description: description.trim(),
                category: category!,
                contact_phone: contactPhone.trim() || undefined,
            };

            if (selectedAddressId !== "new") {
                return requestService.create({ ...base, address_id: selectedAddressId });
            }

            return requestService.create({
                ...base,
                address: {
                    label: label.trim() || undefined,
                    flat_number: flatNumber.trim() || undefined,
                    building_number: buildingNumber.trim() || undefined,
                    area_locality: areaLocality.trim(),
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: stateName.trim(),
                    country: country.trim() || "India",
                    postal_code: postalCode.trim(),
                },
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["requests"] });
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });
            router.back();
        },
    });

    const newAddressValid =
        areaLocality.trim().length >= 2 &&
        city.trim().length >= 2 &&
        stateName.trim().length >= 2 &&
        country.trim().length >= 2 &&
        postalCode.trim().length >= 4;

    const valid =
        title.trim().length >= 3 &&
        description.trim().length >= 10 &&
        category !== null &&
        (selectedAddressId !== "new" || newAddressValid);

    return (
        <Screen>
            <Body muted>
                For gas leaks, fire or electrical danger, contact local emergency services first.
            </Body>

            <Body>Category</Body>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {categories.map((c) => (
                    <Pressable
                        key={c}
                        accessibilityRole="button"
                        accessibilityState={{ selected: category === c }}
                        onPress={() => setCategory(c)}
                        style={{
                            paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
                            borderColor: colors.primary,
                            backgroundColor: category === c ? colors.primary : colors.card,
                        }}
                    >
                        <Text style={{ color: category === c ? colors.onPrimary : colors.primary }}>{c}</Text>
                    </Pressable>
                ))}
            </View>

            <Field label="Problem Title *" placeholder="e.g. Kitchen tap leaking" value={title} onChangeText={setTitle} />
            <Field
                label="Description (min 10 chars) *"
                placeholder="Describe the issue clearly..."
                value={description}
                onChangeText={setDescription}
                multiline
            />
            <Field
                label="Contact Phone"
                placeholder="e.g. +91 98765 43210"
                keyboardType="phone-pad"
                value={contactPhone}
                onChangeText={setContactPhone}
            />

            <Body>Service Address</Body>
            {savedAddresses.map((addr) => {
                const active = selectedAddressId === addr.id;
                return (
                    <Pressable
                        key={addr.id}
                        onPress={() => setSelectedAddressId(addr.id)}
                        style={{
                            padding: 14,
                            borderRadius: radius.card,
                            borderWidth: 1.5,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active ? colors.soft : colors.card,
                            gap: 4,
                        }}
                    >
                        <Text style={{ fontWeight: "700", color: colors.text }}>
                            {addr.label || "Saved Address"}
                        </Text>
                        <Text style={{ color: colors.muted, fontSize: 13 }}>{formatAddress(addr)}</Text>
                    </Pressable>
                );
            })}

            <Pressable
                onPress={() => setSelectedAddressId("new")}
                style={{
                    padding: 12,
                    borderRadius: radius.button,
                    borderWidth: 1,
                    borderColor: selectedAddressId === "new" ? colors.primary : colors.border,
                    backgroundColor: selectedAddressId === "new" ? colors.soft : colors.card,
                    alignItems: "center",
                }}
            >
                <Text style={{ fontWeight: "600", color: colors.primary }}>+ Use a new address</Text>
            </Pressable>

            {selectedAddressId === "new" && (
                <>
                    <Field label="Address Label" placeholder="e.g. Home, Office" value={label} onChangeText={setLabel} />
                    <Field label="Flat / House Number" placeholder="e.g. B-402" value={flatNumber} onChangeText={setFlatNumber} />
                    <Field label="Building Number / Society" placeholder="e.g. Shivalik Heights" value={buildingNumber} onChangeText={setBuildingNumber} />
                    <Field label="Area / Locality *" placeholder="e.g. Paldi" value={areaLocality} onChangeText={setAreaLocality} />
                    <Field label="Landmark (Optional)" placeholder="e.g. Near Paldi Cross Roads" value={landmark} onChangeText={setLandmark} />
                    <Field label="City *" placeholder="e.g. Ahmedabad" value={city} onChangeText={setCity} />
                    <Field label="State *" placeholder="e.g. Gujarat" value={stateName} onChangeText={setStateName} />
                    <Field label="Country *" placeholder="India" value={country} onChangeText={setCountry} />
                    <Field
                        label="Postal / Zip Code *"
                        placeholder="e.g. 380007"
                        keyboardType="number-pad"
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />
                </>
            )}

            {create.error && <ErrorText>{errorMessage(create.error)}</ErrorText>}
            <Button
                label="Submit request"
                onPress={() => create.mutate()}
                loading={create.isPending}
                disabled={!valid}
            />
        </Screen>
    );
}