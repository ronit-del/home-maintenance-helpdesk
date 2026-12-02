import { Link, useRouter } from "expo-router";
import { useState } from "react";

import { AuthShell } from "@/components/design";
import { Body, Button, ErrorText, Field } from "@/components/ui";
import { errorMessage } from "@/services/api";
import { useAuth } from "@/services/auth";

export default function Login() {
    const { login } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        setError("");
        setLoading(true);
        try {
            await login(email, password);
            router.replace("/");
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell title="Welcome back" subtitle="Log in to track your repairs">

            <Field label="Email" value={email} onChangeText={setEmail}
                autoCapitalize="none" keyboardType="email-address" autoComplete="email" />

            <Field label="Password" value={password} onChangeText={setPassword}
                secureTextEntry autoComplete="password" />

            <ErrorText>{error}</ErrorText>

            <Button label="Log in" onPress={submit} loading={loading}
                disabled={!email || !password} />

            <Link href="/register"><Body muted>No account? Register</Body></Link>
        </AuthShell>
    );
}