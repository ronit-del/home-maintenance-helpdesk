import { AccountOverview } from "@/components/account-overview";
import { useAuth } from "@/services/auth";

export default function Account() {
    const { user, logout } = useAuth();

    return <AccountOverview user={user} title="Technician account" onLogout={logout} />;
}
