import axios from "axios";

export const api = axios.create({
    baseURL: process.env.EXPO_PUBLIC_API_URL,
    timeout: 15000,
});

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setApiToken = (value: string | null) => {
    token = value;
};

export const setUnauthorizedHandler = (fn: () => void) => {
    onUnauthorized = fn;
};

api.interceptors.request.use((config) => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        // An expired token logs the user out
        if (error.response?.status === 401 && token) onUnauthorized?.();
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
