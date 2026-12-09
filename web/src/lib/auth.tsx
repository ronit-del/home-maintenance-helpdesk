import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi, getToken, setToken, setWebUnauthorizedHandler } from "../api";
import type { User } from "./types";

interface AuthContextValue {
    user: User | null;
    ready: boolean;
    sessionExpired: boolean;
    dismissSessionExpired: () => void;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(() => !getToken());
    const [sessionExpired, setSessionExpired] = useState(false);

    const logout = useCallback(() => {
        setToken(null);
        queryClient.clear();
        setUser(null);
    }, [queryClient]);

    const manualLogout = useCallback(() => {
        setSessionExpired(false);
        logout();
    }, [logout]);

    useEffect(() => {
        setWebUnauthorizedHandler(() => {
            logout();
            setSessionExpired(true);
        });
        return () => setWebUnauthorizedHandler(null);
    }, [logout]);

    useEffect(() => {
        if (!sessionExpired) return;
        const timer = window.setTimeout(() => setSessionExpired(false), 5000);
        return () => window.clearTimeout(timer);
    }, [sessionExpired]);

    useEffect(() => {
        const token = getToken();
        if (!token) return;
        authApi
            .getMe()
            .then((me) => setUser(me))
            .catch(() => logout())
            .finally(() => setReady(true));
    }, [logout]);

    const login = async (email: string, password: string) => {
        setSessionExpired(false);
        const { access_token } = await authApi.login(email, password);
        setToken(access_token);
        const me = await authApi.getMe();
        if (me.role !== "manager") {
            setToken(null);
            throw new Error("Only managers can access the web dashboard.");
        }
        setUser(me);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                ready,
                sessionExpired,
                dismissSessionExpired: () => setSessionExpired(false),
                login,
                logout: manualLogout,
            }}
        >
            {children}
            {sessionExpired && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="fixed right-4 top-4 z-[10000] flex max-w-[calc(100%-2rem)] items-start gap-3 rounded-xl border border-amber-300/40 bg-slate-950 px-4 py-3 text-sm text-white shadow-2xl"
                >
                    <div className="min-w-0">
                        <div className="font-semibold">Session expired</div>
                        <div className="mt-0.5 text-slate-300">
                            Please log in again to continue.
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setSessionExpired(false)}
                        className="ml-2 text-lg leading-none text-slate-400 hover:text-white"
                    >
                        ×
                    </button>
                </div>
            )}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}