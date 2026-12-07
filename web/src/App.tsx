import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./components/DashboardLayout";
import { AuthProvider, useAuth } from "./lib/auth";
import { LoadingState } from "./components/ui";
import { useManagerLiveNotifications } from "./api/useManagerLiveNotifications";

const Login = lazy(() =>
    import("./features/auth/Login").then((module) => ({ default: module.Login })),
);

const Overview = lazy(() =>
    import("./features/dashboard/Overview").then((module) => ({
        default: module.Overview,
    })),
);

const RequestDetail = lazy(() =>
    import("./features/requests/RequestDetail").then((module) => ({
        default: module.RequestDetail,
    })),
);

const RequestsList = lazy(() =>
    import("./features/requests/RequestsList").then((module) => ({
        default: module.RequestsList,
    })),
);

const Users = lazy(() =>
    import("./features/users/Users").then((module) => ({
        default: module.Users,
    })),
);

const TechnicianForm = lazy(() =>
    import("./features/users/TechnicianForm").then((module) => ({
        default: module.TechnicianForm,
    })),
);

const ServicesCatalog = lazy(() =>
    import("./features/services/ServicesCatalog").then((module) => ({
        default: module.ServicesCatalog,
    })),
);

const CategoryForm = lazy(() =>
    import("./features/services/CategoryForm").then((module) => ({
        default: module.CategoryForm,
    })),
);

const CategoryDetails = lazy(() =>
    import("./features/services/CategoryDetails").then((module) => ({
        default: module.CategoryDetails,
    })),
);

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, ready } = useAuth();
    const isManager = Boolean(ready && user && user.role === "manager");

    useManagerLiveNotifications(isManager);

    if (!ready) return <LoadingState label="Checking your secure session…" />;
    if (!isManager) return <Navigate to="/login" replace />;
    return <>{children}</>;
}

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                    <Suspense
                        fallback={<LoadingState label="Preparing your workspace…" />}
                    >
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
                                <Route path="services" element={<ServicesCatalog />} />
                                <Route path="services/new" element={<CategoryForm />} />
                                <Route
                                    path="services/:categoryId"
                                    element={<CategoryDetails />}
                                />
                                <Route path="users" element={<Users />} />
                                <Route
                                    path="users/technicians/new"
                                    element={<TechnicianForm />}
                                />
                                <Route path="users/:userId/edit" element={<TechnicianForm />} />
                            </Route>
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </Suspense>
                </BrowserRouter>
            </AuthProvider>
        </QueryClientProvider>
    );
}