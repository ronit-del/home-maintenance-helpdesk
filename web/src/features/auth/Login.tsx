import { Wrench } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage } from "../../api";
import { useAuth } from "../../lib/auth";

export function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await login(email, password);
            navigate("/");
        } catch (err) {
            setError(err instanceof Error && err.message.includes("Only managers") ? err.message : errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
            <form
                onSubmit={handleSubmit}
                style={{
                    width: "100%",
                    maxWidth: "400px",
                    backgroundColor: "var(--color-card)",
                    borderRadius: "var(--radius-card)",
                    border: "1px solid var(--color-border)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                        style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "10px",
                            backgroundColor: "var(--color-primary)",
                            color: "var(--color-onPrimary)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Wrench size={22} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: "20px", fontWeight: 700 }}>Manager Sign In</h1>
                        <p style={{ fontSize: "13px", color: "var(--color-muted)" }}>Home Maintenance Helpdesk</p>
                    </div>
                </div>

                <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", fontWeight: 600 }}>
                    Email
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="james.reece@example.com"
                        style={{
                            padding: "10px 12px",
                            borderRadius: "var(--radius-input)",
                            border: "1px solid var(--color-border)",
                            fontSize: "14px",
                        }}
                    />
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", fontWeight: 600 }}>
                    Password
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={{
                            padding: "10px 12px",
                            borderRadius: "var(--radius-input)",
                            border: "1px solid var(--color-border)",
                            fontSize: "14px",
                        }}
                    />
                </label>

                {error && <div style={{ color: "var(--color-danger)", fontSize: "13px" }}>{error}</div>}

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        padding: "12px",
                        borderRadius: "var(--radius-button)",
                        border: "none",
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-onPrimary)",
                        fontWeight: 600,
                        fontSize: "15px",
                        cursor: "pointer",
                        opacity: loading ? 0.7 : 1,
                    }}
                >
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>
        </div>
    );
}