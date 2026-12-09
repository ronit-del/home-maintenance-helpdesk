import axios from "axios";

export const apiClient = axios.create({
    baseURL: process.env.EXPO_PUBLIC_API_URL,
    timeout: 15000,
});

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setApiToken = (value: string | null) => {
    token = value;
};

export const setUnauthorizedHandler = (fn: (() => void) | null) => {
    onUnauthorized = fn;
};

apiClient.interceptors.request.use((config) => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const requestUrl = error.config?.url ?? "";
        const isLoginEndpoint = requestUrl.includes("/auth/login");

        if (error.response?.status === 401 && !isLoginEndpoint && token) {
            token = null;
            onUnauthorized?.();
        }
        return Promise.reject(error);
    },
);

export function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return "Can't reach the server. Check your connection and API address.";
        }
        const detail = error.response.data?.detail;
        if (typeof detail === "string") return detail;
        if (error.response.status === 422)
            return "Please check the details you entered.";
    }
    return "Something went wrong. Please try again.";
}