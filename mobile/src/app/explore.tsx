import * as Icons from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    Body,
    Button,
    Card,
    EmptyState,
    ErrorText,
    Field,
    Loading,
    Screen,
    Title,
    colors,
} from "@/components/ui";
import { categoryIcon, IconBadge } from "@/components/design";
import { catalogService, errorMessage } from "@/services";

export default function Explore() {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const {
        data: categories = [],
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ["catalog", "categories"],
        queryFn: catalogService.list,
    });

    const visibleCategories = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return categories;
        return categories.filter(
            (category) =>
                category.name.toLowerCase().includes(query) ||
                category.description?.toLowerCase().includes(query),
        );
    }, [categories, search]);

    if (isLoading) return <Loading label="Loading services" />;

    return (
        <Screen>
            <View style={styles.heading}>
                <Text style={styles.eyebrow}>HOMECARE DIRECTORY</Text>
                <Title>Explore services</Title>
                <Body muted>Find the right help for every corner of your home.</Body>
            </View>

            <Field
                label="Search categories"
                placeholder="Try plumbing, cleaning..."
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
            />

            {error ? (
                <>
                    <ErrorText>{errorMessage(error)}</ErrorText>
                    <Button
                        label="Try again"
                        variant="secondary"
                        onPress={() => {
                            void refetch();
                        }}
                    />
                </>
            ) : visibleCategories.length === 0 ? (
                <EmptyState
                    icon="magnify"
                    title={search ? "No categories found" : "No services available"}
                    message={
                        search
                            ? "Try another search term."
                            : "Service categories will appear here when available."
                    }
                />
            ) : (
                <View style={styles.list}>
                    {visibleCategories.map((category, index) => (
                        <Card
                            key={category.id}
                            onPress={() =>
                                router.push({
                                    pathname: "/(resident)/category/[id]",
                                    params: { id: String(category.id) },
                                })
                            }
                            style={{ marginTop: index === 0 ? 2 : 0 }}
                        >
                            <View style={styles.categoryRow}>
                                <IconBadge name={categoryIcon(category)} size={52} />
                                <View style={styles.categoryCopy}>
                                    <Text style={styles.categoryName}>{category.name}</Text>
                                    <Text numberOfLines={2} style={styles.categoryDescription}>
                                        {category.description ||
                                            `${category.subcategories.length} services available`}
                                    </Text>
                                </View>
                                <Icons.MaterialCommunityIcons
                                    name="arrow-up-right"
                                    size={20}
                                    color={colors.primary}
                                />
                            </View>
                        </Card>
                    ))}
                </View>
            )}
        </Screen>
    );
}

const styles = StyleSheet.create({
    heading: { gap: 7, marginBottom: 4 },

    eyebrow: {
        color: colors.primary,
        fontSize: 10,
        fontWeight: "800",
        letterSpacing: 1.1,
    },

    list: { gap: 12 },
    categoryRow: { flexDirection: "row", alignItems: "center", gap: 13 },
    categoryCopy: { flex: 1, gap: 4 },
    categoryName: { color: colors.text, fontSize: 15, fontWeight: "800" },
    categoryDescription: { color: colors.muted, fontSize: 12, lineHeight: 17 },
});
