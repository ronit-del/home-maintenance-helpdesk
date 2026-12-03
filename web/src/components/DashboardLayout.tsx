import {
    ChevronDown,
    ClipboardList,
    LayoutDashboard,
    LogOut,
    Menu,
    Users,
    Wrench,
    X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { activeThemeName, applyTheme } from "../theme";
import { themes, type ThemeName } from "../theme/themes";

const navItems = [
    { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/requests", label: "Requests", icon: ClipboardList },
    { to: "/services", label: "Services", icon: Wrench },
    { to: "/users", label: "Users & technicians", icon: Users },
];

export function DashboardLayout() {
    const { user, logout } = useAuth();
    const [currentTheme, setCurrentTheme] = useState<ThemeName>(activeThemeName);
    const [menuOpen, setMenuOpen] = useState(false);
    const { pathname } = useLocation();
    const currentPage = navItems.find((item) => item.end ? pathname === item.to : pathname.startsWith(item.to));

    const handleThemeSwitch = (name: ThemeName) => {
        setCurrentTheme(name);
        applyTheme(name);
    };

    const avatar = user?.name?.trim().slice(0, 1).toUpperCase() ?? "M";

    return (
        <div className="min-h-screen bg-canvas text-ink">
            {menuOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
                    onClick={() => setMenuOpen(false)}
                />
            )}

            <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-line bg-surface px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${menuOpen ? "translate-x-0 shadow-2xl shadow-black/60" : "-translate-x-full"}`}>
                <div className="mb-9 flex items-center justify-between px-2">
                    <Link to="/" className="flex items-center gap-3 no-underline" aria-label="FixDesk home">
                        <span className="grid size-10 place-items-center rounded-xl bg-brand text-brand-ink shadow-lg shadow-brand/15">
                            <Wrench size={20} strokeWidth={2.2} />
                        </span>
                        <span>
                            <span className="block text-base font-bold tracking-tight text-ink">FixDesk</span>
                            <span className="mt-0.5 block text-[9px] font-bold tracking-[.17em] text-ink-muted">MAINTENANCE OPS</span>
                        </span>
                    </Link>
                    <button className="btn-quiet lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
                        <X size={18} />
                    </button>
                </div>

                <div className="px-3 pb-3 text-[9px] font-bold uppercase tracking-[.16em] text-ink-muted/70">Workspace</div>
                <nav aria-label="Main navigation" className="flex flex-col gap-1">
                    {navItems.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                                `group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold no-underline transition ${isActive
                                    ? "bg-brand/10 text-brand ring-1 ring-inset ring-brand/15 before:absolute before:-left-4 before:h-6 before:w-[3px] before:rounded-r-full before:bg-brand"
                                    : "text-ink-muted hover:bg-white/[0.045] hover:text-ink"
                                }`
                            }
                        >
                            <Icon size={17} strokeWidth={1.9} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* <div className="mt-auto space-y-4">
                    <label className="block space-y-2 px-1 text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">
                        Appearance
                        <span className="relative block">
                            <select
                                aria-label="Appearance theme"
                                value={currentTheme}
                                onChange={(event) => handleThemeSwitch(event.target.value as ThemeName)}
                                className="field appearance-none py-2.5 pr-9 text-xs font-medium capitalize"
                            >
                                {(Object.keys(themes) as ThemeName[]).map((name) => (
                                    <option key={name} value={name}>{name === "midnight" ? "Midnight" : name}</option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </span>
                    </label>
                    <div className="border-t border-line pt-4">
                        <div className="flex min-w-0 items-center gap-3 px-1">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-brand-soft text-xs font-bold text-brand">{avatar}</span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold text-ink">{user?.name}</span>
                                <span className="mt-0.5 block truncate text-[10px] text-ink-muted">{user?.email}</span>
                            </span>
                            <button onClick={logout} className="btn-quiet !size-9 !min-h-9 !p-0" title="Log out" aria-label="Log out">
                                <LogOut size={15} />
                            </button>
                        </div>
                    </div>
                </div> */}
            </aside>

            <div className="min-h-screen lg:pl-[264px]">
                <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-line/80 bg-canvas/85 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((open) => !open)}
                            className="btn-secondary !size-10 !min-h-10 !p-0 lg:hidden"
                        >
                            {menuOpen ? <X size={18} /> : <Menu size={18} />}
                        </button>
                        <div className="min-w-0">
                            {/* <div className="hidden text-[9px] font-bold uppercase tracking-[.15em] text-ink-muted sm:block">FixDesk <span className="px-1 text-line">/</span> Workspace</div> */}
                            <div className="truncate text-sm font-semibold text-ink">{currentPage?.label ?? "Request details"}</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <span className="grid size-9 place-items-center rounded-full border border-line bg-brand-soft text-xs font-bold text-brand">{avatar}</span>
                        <span className="hidden text-xs font-semibold text-ink sm:block">{user?.name}</span>
                        <button onClick={logout} className="btn-quiet !size-9 !min-h-9 !p-0 sm:hidden" title="Log out" aria-label="Log out">
                            <LogOut size={16} />
                        </button>
                    </div>
                </header>
                <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 lg:px-5 lg:py-5">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
