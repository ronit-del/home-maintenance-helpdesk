import { Redirect } from "expo-router";

import { Body, Button, Loading, Screen, Title } from "@/components/ui";
import { useAuth } from "@/services/auth";

export default function Index() {
    const { user, ready, logout } = useAuth();

    if (!ready) return <Loading />;
    // if (!user) return <Redirect href="/login" />;
    if (!user) return <Redirect href="/welcome" />;
    if (user.role === "resident") return <Redirect href="/home" />;
    if (user.role === "technician") return <Redirect href="/jobs" />;

    return (
        <Screen>
            <Title>Managers use the web dashboard</Title>
            <Body muted>This app is for residents and technicians.</Body>
            <Button label="Log out" variant="secondary" onPress={logout} />
        </Screen>
    );
}