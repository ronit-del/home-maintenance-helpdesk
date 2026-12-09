import * as Icons from "@expo/vector-icons";
import { Text, View } from "react-native";
import { Avatar } from "@/components/design";
import { Button, Card, Screen, Title, colors } from "@/components/ui";
import { formatAddress } from "@/lib/types";
import type { User } from "@/lib/types";

export function AccountOverview({
    user,
    title,
    onLogout,
}: {
    user: User | null;
    title: string;
    onLogout: () => void;
}) {
    return (
        <Screen>
            <View style={{ gap: 5, marginBottom: 4 }}>
                <Text style={{ color: colors.muted, fontSize: 13, fontWeight: "600" }}>
                    {title}
                </Text>
                <Title>Your profile</Title>
            </View>

            <Card>
                <View style={{ alignItems: "center", gap: 10, paddingVertical: 8 }}>
                    <Avatar name={user?.name ?? ""} size={84} />
                    <Text
                        style={{
                            color: colors.text,
                            fontSize: 21,
                            fontWeight: "800",
                            textAlign: "center",
                        }}
                    >
                        {user?.name}
                    </Text>
                    <View
                        style={{
                            borderRadius: 999,
                            backgroundColor: colors.soft,
                            paddingHorizontal: 11,
                            paddingVertical: 6,
                        }}
                    >
                        <Text
                            style={{
                                color: colors.softText,
                                fontSize: 11,
                                fontWeight: "800",
                                textTransform: "capitalize",
                            }}
                        >
                            {user?.role}
                        </Text>
                    </View>
                </View>
            </Card>

            <Card>
                <Text
                    style={{
                        color: colors.text,
                        fontSize: 15,
                        fontWeight: "800",
                        marginBottom: 2,
                    }}
                >
                    Account details
                </Text>
                <InfoRow icon="email-outline" label="Email" value={user?.email} />
                {user?.phone ? (
                    <InfoRow icon="phone-outline" label="Phone" value={user.phone} />
                ) : null}
                {user?.address ? (
                    <InfoRow
                        icon="map-marker-outline"
                        label="Home address"
                        value={formatAddress(user.address)}
                    />
                ) : null}
            </Card>

            <Button label="Log out" variant="danger" onPress={onLogout} />
        </Screen>
    );
}

function InfoRow({
    icon,
    label,
    value,
}: {
    icon: "email-outline" | "phone-outline" | "map-marker-outline";
    label: string;
    value?: string | null;
}) {
    return (
        <View
            style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: 12,
                paddingVertical: 10,
            }}
        >
            <View
                style={{
                    width: 36,
                    height: 36,
                    borderRadius: 12,
                    backgroundColor: colors.soft,
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <Icons.MaterialCommunityIcons
                    name={icon}
                    size={18}
                    color={colors.primary}
                />
            </View>
            <View style={{ flex: 1, gap: 3, paddingTop: 1 }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: "600" }}>
                    {label}
                </Text>
                <Text
                    style={{
                        color: colors.text,
                        fontSize: 13,
                        lineHeight: 19,
                        fontWeight: "600",
                    }}
                >
                    {value || "Not provided"}
                </Text>
            </View>
        </View>
    );
}
