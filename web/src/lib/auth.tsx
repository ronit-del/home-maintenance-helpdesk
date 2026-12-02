import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi, getToken, setToken } from "../api";
import type { User } from "./types";

interface AuthContextValue {
    user: User | null;
    ready: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(() => !getToken());

    const logout = useCallback(() => {
        setToken(null);
        queryClient.clear();
        setUser(null);
    }, [queryClient]);

    useEffect(() => {
        const token = getToken();
        if (!token) return;
        authApi
            .getMe()
            .then((me) => setUser(me))
            .catch(() => setToken(null))
            .finally(() => setReady(true));
    }, []);

    const login = async (email: string, password: string) => {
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
        <AuthContext.Provider value={{ user, ready, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}