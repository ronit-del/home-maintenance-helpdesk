import * as Icons from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AddressFormModal } from "@/components/AddressFormModal";
import { Button, ErrorText, cardShadow, colors, radius } from "@/components/ui";
import { useAuth } from "@/services/auth";
import { formatAddress, type Address, type AddressInput } from "@/lib/types";
import { addressService, errorMessage } from "@/services";

export default function ResidentProfile() {
    const { user, logout, refreshUser } = useAuth();
    const queryClient = useQueryClient();

    const [modalVisible, setModalVisible] = useState(false);
    const [editingAddress, setEditingAddress] = useState<Address | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const { data: addresses = [], isLoading } = useQuery({
        queryKey: ["addresses"],
        queryFn: addressService.listMine,
    });

    const saveAddress = useMutation({
        mutationFn: (payload: AddressInput) => {
            if (editingAddress) {
                return addressService.update(editingAddress.id, payload);
            }
            return addressService.create(payload);
        },
        onSuccess: async () => {
            setActionError(null);
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });
            if (refreshUser) await refreshUser();
            setModalVisible(false);
            setEditingAddress(null);
        },
    });

    const makeDefault = useMutation({
        mutationFn: (id: number) => addressService.setDefault(id),
        onSuccess: async () => {
            setActionError(null);
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });
            if (refreshUser) await refreshUser();
        },
        onError: (err) => setActionError(errorMessage(err)),
    });

    const deleteAddress = useMutation({
        mutationFn: (id: number) => addressService.remove(id),
        onSuccess: async () => {
            setActionError(null);
            await queryClient.invalidateQueries({ queryKey: ["addresses"] });
            if (refreshUser) await refreshUser();
        },
        onError: (err) => setActionError(errorMessage(err)),
    });

    const openAddModal = () => {
        setEditingAddress(null);
        saveAddress.reset();
        setModalVisible(true);
    };

    const openEditModal = (addr: Address) => {
        setEditingAddress(addr);
        saveAddress.reset();
        setModalVisible(true);
    };

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <LinearGradient
                colors={[colors.gradientTop, colors.gradientMid, colors.background]}
                locations={[0, 0.55, 1]}
                style={styles.topGradient}
            />

            <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* User Info Card */}
                    <View style={styles.profileCard}>
                        <View style={styles.avatar}>
                            <Icons.MaterialCommunityIcons
                                name="account"
                                size={34}
                                color={colors.onPrimary}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.userName}>{user?.name}</Text>
                            <Text style={styles.userSub}>{user?.email}</Text>
                            {user?.phone && <Text style={styles.userSub}>{user.phone}</Text>}
                        </View>
                    </View>

                    {/* Saved Addresses Section */}
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>
                            Saved Addresses ({addresses.length})
                        </Text>
                        <Pressable onPress={openAddModal} style={styles.addBtn}>
                            <Icons.MaterialCommunityIcons
                                name="plus"
                                size={16}
                                color={colors.onPrimary}
                            />
                            <Text style={styles.addBtnText}>Add New</Text>
                        </Pressable>
                    </View>

                    {actionError ? <ErrorText>{actionError}</ErrorText> : null}

                    {isLoading ? (
                        <Text style={{ color: colors.muted }}>
                            Loading saved addresses...
                        </Text>
                    ) : addresses.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Text style={{ color: colors.muted, textAlign: "center" }}>
                                No saved addresses yet. Add your home or office address for
                                faster bookings.
                            </Text>
                        </View>
                    ) : (
                        addresses.map((addr) => {
                            const isPrimary = user?.address_id === addr.id;
                            return (
                                <View
                                    key={addr.id}
                                    style={[
                                        styles.addrCard,
                                        isPrimary && {
                                            borderColor: colors.primary,
                                            borderWidth: 1.5,
                                        },
                                    ]}
                                >
                                    <View style={styles.addrTopRow}>
                                        <View
                                            style={{
                                                flexDirection: "row",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <Icons.MaterialCommunityIcons
                                                name="map-marker"
                                                size={18}
                                                color={colors.primary}
                                            />
                                            <Text style={styles.addrLabel}>
                                                {addr.label || "Saved Address"}
                                            </Text>
                                            {isPrimary && (
                                                <View style={styles.defaultBadge}>
                                                    <Text style={styles.defaultBadgeText}>Default</Text>
                                                </View>
                                            )}
                                        </View>

                                        <View style={{ flexDirection: "row", gap: 8 }}>
                                            <Pressable
                                                onPress={() => openEditModal(addr)}
                                                style={styles.iconActionBtn}
                                            >
                                                <Icons.MaterialCommunityIcons
                                                    name="pencil-outline"
                                                    size={17}
                                                    color={colors.primary}
                                                />
                                            </Pressable>

                                            <Pressable
                                                onPress={() => deleteAddress.mutate(addr.id)}
                                                style={styles.iconActionBtn}
                                            >
                                                <Icons.MaterialCommunityIcons
                                                    name="trash-can-outline"
                                                    size={17}
                                                    color={colors.danger}
                                                />
                                            </Pressable>
                                        </View>
                                    </View>

                                    <Text style={styles.addrBody}>{formatAddress(addr)}</Text>

                                    {!isPrimary && (
                                        <Pressable
                                            onPress={() => makeDefault.mutate(addr.id)}
                                            style={styles.setDefaultLink}
                                        >
                                            <Text style={styles.setDefaultText}>
                                                Set as Default Address
                                            </Text>
                                        </Pressable>
                                    )}
                                </View>
                            );
                        })
                    )}

                    <View style={{ marginTop: 12 }}>
                        <Button label="Sign Out" variant="soft" onPress={logout} />
                    </View>
                </ScrollView>
            </SafeAreaView>

            <AddressFormModal
                visible={modalVisible}
                initialAddress={editingAddress}
                loading={saveAddress.isPending}
                error={saveAddress.error ? errorMessage(saveAddress.error) : null}
                onClose={() => {
                    setModalVisible(false);
                    setEditingAddress(null);
                }}
                onSubmit={(payload) => saveAddress.mutate(payload)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    topGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 240 },
    scrollContent: { padding: 20, paddingBottom: 110, gap: 14 },

    profileCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 18,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    avatar: {
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
    },

    userName: { fontSize: 18, fontWeight: "800", color: colors.text },
    userSub: { fontSize: 13, color: colors.muted, marginTop: 2 },

    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 6,
    },

    sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text },

    addBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: colors.primary,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
    },

    addBtnText: { color: colors.onPrimary, fontSize: 12, fontWeight: "700" },

    emptyCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 20,
        borderWidth: 1,
        borderColor: colors.border,
    },

    addrCard: {
        backgroundColor: colors.card,
        borderRadius: radius.card,
        padding: 14,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
        ...cardShadow,
    },

    addrTopRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    addrLabel: { fontSize: 15, fontWeight: "700", color: colors.text },

    defaultBadge: {
        backgroundColor: colors.soft,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
    },

    defaultBadgeText: { fontSize: 11, fontWeight: "700", color: colors.primary },

    iconActionBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.background,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.border,
    },

    addrBody: { fontSize: 13, color: colors.muted, lineHeight: 19 },
    setDefaultLink: { alignSelf: "flex-start", paddingTop: 2 },
    setDefaultText: { fontSize: 12, fontWeight: "700", color: colors.primary },
});
