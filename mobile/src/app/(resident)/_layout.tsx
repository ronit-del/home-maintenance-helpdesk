import { Stack } from "expo-router";

export default function ResidentLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="category/[id]" />
            <Stack.Screen name="service/[id]" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="payment" />
            <Stack.Screen name="booking-confirmed" />
            <Stack.Screen name="requests/[id]" options={{ headerShown: true, title: "Booking Details" }} />
        </Stack>
    );
}