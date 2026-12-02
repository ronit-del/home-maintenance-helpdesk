import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./components/DashboardLayout";
import { AuthProvider, useAuth } from "./lib/auth";
import { Login } from "./features/auth/Login";
import { Overview } from "./features/dashboard/Overview";
import { RequestDetail } from "./features/requests/RequestDetail";
import { RequestsList } from "./features/requests/RequestsList";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, ready } = useAuth();
    if (!ready) return <div style={{ padding: "40px" }}>Loading...</div>;
    if (!user || user.role !== "manager") return <Navigate to="/login" replace />;
    return <>{children}</>;
}

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route
                            path="/"
                            element={
                                <ProtectedRoute>
                                    <DashboardLayout />
                                </ProtectedRoute>
                            }
                        >
                            <Route index element={<Overview />} />
                            <Route path="requests" element={<RequestsList />} />
                            <Route path="requests/:id" element={<RequestDetail />} />
                            <Route path="units" element={<div>Units Management (Coming Next)</div>} />
                            <Route path="users" element={<div>Users & Technicians Management (Coming Next)</div>} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </AuthProvider>
        </QueryClientProvider>
    );
}