import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { clearToken, getStoredToken, storeToken } from "@/services/storage";
import type { AddressInput, User } from "@/lib/types";
import { authService, setApiToken, setUnauthorizedHandler } from "@/services";

interface AuthContextValue {
    user: User | null;
    ready: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (
        name: string,
        email: string,
        password: string,
        address?: AddressInput,
    ) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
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

    const refreshUser = useCallback(async () => {
        const me = await authService.getMe();
        setUser(me);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            logout();
        });
        (async () => {
            const saved = await getStoredToken();
            if (saved) {
                setApiToken(saved);
                try {
                    await refreshUser();
                } catch {
                    setApiToken(null);
                    await clearToken();
                }
            }
            setReady(true);
        })();
    }, [logout, refreshUser]);

    const login = async (email: string, password: string) => {
        const { access_token } = await authService.login(email, password);
        setApiToken(access_token);
        try {
            await refreshUser();
        } catch (error) {
            setApiToken(null);
            throw error;
        }
        await storeToken(access_token);
    };

    const register = async (
        name: string,
        email: string,
        password: string,
        address?: AddressInput,
    ) => {
        await authService.register(name, email, password, address);
        await login(email, password);
    };

    return (
        <AuthContext.Provider value={{ user, ready, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used inside AuthProvider");
    return value;
}