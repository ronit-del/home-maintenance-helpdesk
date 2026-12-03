import { themes, type ThemeName } from "./themes";

export const DEFAULT_THEME: ThemeName = "midnight";

const fromEnv = import.meta.env.VITE_THEME;
export const activeThemeName: ThemeName =
    fromEnv && Object.keys(themes).includes(fromEnv)
        ? (fromEnv as ThemeName)
        : DEFAULT_THEME;

export const activeTheme = themes[activeThemeName];

export function applyTheme(name: ThemeName = activeThemeName) {
    const t = themes[name];
    const root = document.documentElement;
    Object.entries(t.colors).forEach(([key, value]) => {
        root.style.setProperty(`--color-${key}`, value);
    });
    Object.entries(t.radius).forEach(([key, value]) => {
        root.style.setProperty(`--radius-${key}`, value);
    });
    root.style.setProperty("--color-canvas", t.colors.background);
    root.style.setProperty("--color-surface", t.colors.card);
    root.style.setProperty("--color-surface-raised", t.colors.dark);
    root.style.setProperty("--color-line", t.colors.border);
    root.style.setProperty("--color-ink", t.colors.text);
    root.style.setProperty("--color-ink-muted", t.colors.muted);
    root.style.setProperty("--color-brand", t.colors.primary);
    root.style.setProperty("--color-brand-soft", t.colors.soft);
    root.style.setProperty("--color-brand-ink", t.colors.onPrimary);
}