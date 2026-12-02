import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Body, Button, ErrorText, Field, Screen, colors } from "@/components/ui";
import { errorMessage } from "@/services/api";
import type { Category } from "@/lib/types";
import { requestService } from "@/services";

const categories: Category[] = [
    "plumbing", "electrical", "carpentry", "appliance", "cleaning", "other",
];

export default function NewRequest() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const params = useLocalSearchParams<{ category?: string }>();
    const [category, setCategory] = useState<Category | null>(
        categories.includes(params.category as Category) ? (params.category as Category) : null,
    );

    const create = useMutation({
        mutationFn: () => requestService.create({ title, description, category: category! }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["requests"] });
            router.back();
        },
    });

    const valid = title.trim().length >= 3 && description.trim().length >= 10 && category;

    return (
        <Screen>
            <Body muted>
                For gas leaks, fire or electrical danger, contact local emergency services first.
            </Body>
            <Field label="Title" value={title} onChangeText={setTitle} />
            <Field label="Description (at least 10 characters)" value={description}
                onChangeText={setDescription} multiline />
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
            {create.error && <ErrorText>{errorMessage(create.error)}</ErrorText>}
            <Button label="Submit request" onPress={() => create.mutate()}
                loading={create.isPending} disabled={!valid} />
        </Screen>
    );
}