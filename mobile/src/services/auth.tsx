import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import type { AddressInput, User } from "@/lib/types";
import { authService, setApiToken, setUnauthorizedHandler } from "@/services";
import { clearToken, getStoredToken, storeToken } from "@/services/storage";

interface AuthContextValue {
    user: User | null;
    ready: boolean;
    sessionExpired: boolean;
    dismissSessionExpired: () => void;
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
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [ready, setReady] = useState(false);
    const [sessionExpired, setSessionExpired] = useState(false);
    const isLoggingOut = useRef(false);

    const logout = useCallback(async () => {
        if (isLoggingOut.current) return;
        isLoggingOut.current = true;
        try {
            setApiToken(null);
            await clearToken();
            queryClient.clear();
            setUser(null);
            router.replace("/(auth)/welcome");
        } finally {
            isLoggingOut.current = false;
        }
    }, [queryClient, router]);

    const manualLogout = useCallback(async () => {
        setSessionExpired(false);
        await logout();
    }, [logout]);

    const refreshUser = useCallback(async () => {
        const me = await authService.getMe();
        setUser(me);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            void logout();
            setSessionExpired(true);
        });
        return () => setUnauthorizedHandler(null);
    }, [logout]);

    useEffect(() => {
        if (!sessionExpired) return;
        const timer = setTimeout(() => setSessionExpired(false), 5000);
        return () => clearTimeout(timer);
    }, [sessionExpired]);

    useEffect(() => {
        (async () => {
            const saved = await getStoredToken();
            if (saved) {
                setApiToken(saved);
                try {
                    await refreshUser();
                } catch {
                    setApiToken(null);
                    await clearToken();
                    setUser(null);
                }
            }
            setReady(true);
        })();
    }, [refreshUser]);

    // Re-validate session when app returns from background
    useEffect(() => {
        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active" && user) {
                refreshUser().catch(() => {
                    // 401 interceptor automatically calls logout()
                });
            }
        });
        return () => sub.remove();
    }, [user, refreshUser]);

    const login = async (email: string, password: string) => {
        setSessionExpired(false);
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
        <AuthContext.Provider
            value={{
                user,
                ready,
                sessionExpired,
                dismissSessionExpired: () => setSessionExpired(false),
                login,
                register,
                logout: manualLogout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used inside AuthProvider");
    return value;
}