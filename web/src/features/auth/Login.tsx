import { ArrowRight, Check, Eye, EyeOff, ShieldCheck, Wrench } from "lucide-react";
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
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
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
        <main className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_.95fr]">
            <section className="relative hidden min-h-screen overflow-hidden border-r border-line bg-surface px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-20">
                <div className="absolute -left-48 top-20 size-[500px] rounded-full border border-brand/10" />
                <div className="absolute -left-28 top-40 size-[340px] rounded-full border border-brand/10" />
                <div className="absolute bottom-[-18rem] right-[-12rem] size-[520px] rounded-full bg-brand/[.035] blur-3xl" />
                <div className="relative flex w-fit items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-brand text-brand-ink"><Wrench size={20} /></span>
                    <span><span className="block text-base font-bold tracking-tight text-ink">FixDesk</span><span className="block text-[9px] font-bold tracking-[.17em] text-ink-muted">MAINTENANCE OPS</span></span>
                </div>
                <div className="relative max-w-xl">
                    <span className="eyebrow">HOME SERVICES, IN SYNC</span>
                    <h1 className="mt-5 text-5xl font-semibold leading-[1.1] tracking-[-.055em] text-ink xl:text-6xl">Great service starts with a <span className="text-brand">clear view.</span></h1>
                    <p className="mt-5 max-w-md text-sm leading-7 text-ink-muted">A calmer workspace for coordinating maintenance requests, service teams, and the details that keep every job moving.</p>
                    <div className="mt-10 flex flex-wrap gap-2">
                        {["Requests", "Technicians", "Service catalog"].map((item) => (
                            <span key={item} className="flex items-center gap-2 rounded-full border border-line bg-canvas/75 px-3 py-2 text-[10px] font-semibold text-ink-muted"><Check size={12} className="text-brand" />{item}</span>
                        ))}
                    </div>
                </div>
                <div className="relative flex items-center gap-2 text-[10px] text-ink-muted"><ShieldCheck size={14} className="text-brand" /> Secure manager access · FixDesk workspace</div>
            </section>

            <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
                <div className="w-full max-w-[410px]">
                    <div className="mb-12 flex w-fit items-center gap-2.5 lg:hidden">
                        <span className="grid size-9 place-items-center rounded-xl bg-brand text-brand-ink"><Wrench size={18} /></span>
                        <span className="text-sm font-bold text-ink">FixDesk</span>
                    </div>
                    <div className="mb-8">
                        <span className="eyebrow">WELCOME BACK</span>
                        <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em] text-ink">Sign in to your workspace</h2>
                        <p className="mt-2 text-sm leading-6 text-ink-muted">Use your manager credentials to continue.</p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <label className="field-label">
                            Work email
                            <input
                                type="email"
                                required
                                autoComplete="username"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="you@company.com"
                                className="field mt-1 !h-12"
                            />
                        </label>
                        <label className="field-label">
                            Password
                            <span className="relative mt-1 block">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    className="field !h-12 pr-12"
                                />
                                <button
                                    type="button"
                                    className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition hover:bg-white/5 hover:text-ink"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </span>
                        </label>
                        {error && <div role="alert" className="rounded-xl border border-negative/20 bg-negative/[.06] px-4 py-3 text-xs leading-5 text-negative">{error}</div>}
                        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full !h-12 !text-sm">
                            {loading ? "Signing you in…" : "Sign in"}
                            {!loading && <ArrowRight size={16} />}
                        </button>
                    </form>
                    <p className="mt-8 border-t border-line pt-5 text-center text-[10px] leading-5 text-ink-muted">
                        Access is restricted to authorized managers.<br />Need help? Contact your workspace administrator.
                    </p>
                </div>
            </section>
        </main>
    );
}
