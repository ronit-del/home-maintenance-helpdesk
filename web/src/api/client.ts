import axios from "axios";

export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8001",
    timeout: 15000,
});

const TOKEN_KEY = "helpdesk_web_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token: string | null) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
};

apiClient.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) return "Cannot reach server. Check that FastAPI is running.";
        const detail = error.response.data?.detail;
        if (typeof detail === "string") return detail;
    }
    return "Something went wrong. Please try again.";
}
