import { Redirect } from "expo-router";
import { useAuth } from "@/services/auth";

export default function Index() {
    const { user, ready } = useAuth();

    if (!ready) return null;
    if (!user) return <Redirect href="/(auth)/welcome" />;
    if (user.role === "technician")
        return <Redirect href="/(technician)/(tabs)/home" />;

    return <Redirect href="/(resident)/(tabs)/home" />;
}
