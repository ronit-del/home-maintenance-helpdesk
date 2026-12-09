import axios from "axios";

export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8001",
    timeout: 15000,
});

const TOKEN_KEY = "helpdesk_web_token";
let onUnauthorized: (() => void) | null = null;

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token: string | null) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
};

export const setWebUnauthorizedHandler = (fn: (() => void) | null) => {
    onUnauthorized = fn;
};

apiClient.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const requestUrl = error.config?.url ?? "";
        const isLoginEndpoint = requestUrl.includes("/auth/login");

        if (error.response?.status === 401 && !isLoginEndpoint && getToken()) {
            setToken(null);
            onUnauthorized?.();
        }
        return Promise.reject(error);
    },
);

export function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) return "Cannot reach server. Check that FastAPI is running.";
        const detail = error.response.data?.detail;
        if (typeof detail === "string") return detail;
    }
    return "Something went wrong. Please try again.";
}