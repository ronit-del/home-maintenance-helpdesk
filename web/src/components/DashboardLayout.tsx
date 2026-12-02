import { Building2, ClipboardList, LayoutDashboard, LogOut, Users, Wrench } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { activeThemeName, applyTheme } from "../theme";
import { themes, type ThemeName } from "../theme/themes";
import { useState } from "react";

const navItems = [
    { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/requests", label: "Requests", icon: ClipboardList },
    { to: "/units", label: "Units", icon: Building2 },
    { to: "/users", label: "Users & Techs", icon: Users },
];

export function DashboardLayout() {
    const { user, logout } = useAuth();
    const [currentTheme, setCurrentTheme] = useState<ThemeName>(activeThemeName);

    const handleThemeSwitch = (name: ThemeName) => {
        setCurrentTheme(name);
        applyTheme(name);
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh" }}>
            {/* Sidebar */}
            <aside
                style={{
                    width: "250px",
                    backgroundColor: "var(--color-card)",
                    borderRight: "1px solid var(--color-border)",
                    display: "flex",
                    flexDirection: "column",
                    padding: "24px 16px",
                    gap: "24px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "0 8px" }}>
                    <div
                        style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "10px",
                            backgroundColor: "var(--color-primary)",
                            color: "var(--color-onPrimary)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Wrench size={20} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: "16px" }}>FixDesk</div>
                        <div style={{ fontSize: "12px", color: "var(--color-muted)" }}>Manager Portal</div>
                    </div>
                </div>

                <nav style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1 }}>
                    {navItems.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            style={({ isActive }) => ({
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                padding: "10px 14px",
                                borderRadius: "var(--radius-button)",
                                textDecoration: "none",
                                fontWeight: 600,
                                fontSize: "14px",
                                backgroundColor: isActive ? "var(--color-primary)" : "transparent",
                                color: isActive ? "var(--color-onPrimary)" : "var(--color-text)",
                            })}
                        >
                            <Icon size={18} />
                            {label}
                        </NavLink>
                    ))}
                </nav>

                {/* Live Theme Switcher Preview */}
                <div
                    style={{
                        padding: "12px",
                        borderRadius: "var(--radius-card)",
                        backgroundColor: "var(--color-background)",
                        border: "1px solid var(--color-border)",
                    }}
                >
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-muted)", marginBottom: "8px", textTransform: "uppercase" }}>
                        Theme Switcher
                    </div>
                    <select
                        value={currentTheme}
                        onChange={(e) => handleThemeSwitch(e.target.value as ThemeName)}
                        style={{
                            width: "100%",
                            padding: "6px 8px",
                            borderRadius: "8px",
                            border: "1px solid var(--color-border)",
                            backgroundColor: "var(--color-card)",
                            color: "var(--color-text)",
                            fontSize: "13px",
                        }}
                    >
                        {(Object.keys(themes) as ThemeName[]).map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Manager Account Footer */}
                <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "16px" }}>
                    <div style={{ fontSize: "14px", fontWeight: 600 }}>{user?.name}</div>
                    <div style={{ fontSize: "12px", color: "var(--color-muted)", marginBottom: "12px" }}>{user?.email}</div>
                    <button
                        onClick={logout}
                        style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            padding: "9px",
                            borderRadius: "var(--radius-button)",
                            border: "1px solid var(--color-border)",
                            backgroundColor: "var(--color-card)",
                            color: "var(--color-text)",
                            fontWeight: 600,
                            fontSize: "13px",
                            cursor: "pointer",
                        }}
                    >
                        <LogOut size={16} /> Log out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, padding: "32px", maxWidth: "1200px" }}>
                <Outlet />
            </main>
        </div>
    );
}