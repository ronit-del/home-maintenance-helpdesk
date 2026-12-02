import { Link, useRouter } from "expo-router";
import { useState } from "react";

import { AuthShell } from "@/components/design";
import { Body, Button, ErrorText, Field } from "@/components/ui";
import { errorMessage } from "@/services/api";
import { useAuth } from "@/services/auth";

export default function Register() {
    const { register } = useAuth();
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        setError("");
        setLoading(true);
        try {
            await register(name, email, password);
            router.replace("/");
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell title="Create account" subtitle="Report and track repairs in your home">
            <Field label="Full name" value={name} onChangeText={setName} />

            <Field label="Email" value={email} onChangeText={setEmail}
                autoCapitalize="none" keyboardType="email-address" autoComplete="email" />

            <Field label="Password (at least 8 characters)" value={password}
                onChangeText={setPassword} secureTextEntry />

            <ErrorText>{error}</ErrorText>

            <Button label="Register" onPress={submit} loading={loading}
                disabled={!name || !email || password.length < 8} />

            <Link href="/login"><Body muted>Already registered? Log in</Body></Link>
        </AuthShell>
    );
}