import { useQueryClient } from "@tanstack/react-query";
import {
    createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from "react";

import { api, setApiToken, setUnauthorizedHandler } from "@/lib/api";
import { clearToken, getStoredToken, storeToken } from "@/lib/storage";
import type { User } from "@/lib/types";

interface AuthContextValue {
    user: User | null;
    ready: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);

    const logout = useCallback(async () => {
        setApiToken(null);
        await clearToken();
        queryClient.clear();
        setUser(null);
    }, [queryClient]);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            logout();
        });
        (async () => {
            const saved = await getStoredToken();
            if (saved) {
                setApiToken(saved);
                try {
                    setUser((await api.get<User>("/auth/me")).data);
                } catch {
                    setApiToken(null);
                    await clearToken();
                }
            }
            setReady(true);
        })();
    }, [logout]);

    const login = async (email: string, password: string) => {
        const form = new URLSearchParams({ username: email.trim(), password });
        const { data } = await api.post<{ access_token: string }>("/auth/login", form);
        setApiToken(data.access_token);
        try {
            setUser((await api.get<User>("/auth/me")).data);
        } catch (error) {
            setApiToken(null);
            throw error;
        }
        await storeToken(data.access_token);
    };

    const register = async (name: string, email: string, password: string) => {
        await api.post("/auth/register", { name: name.trim(), email: email.trim(), password });
        await login(email, password);
    };

    return (
        <AuthContext.Provider value={{ user, ready, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used inside AuthProvider");
    return value;
}