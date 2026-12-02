import { themes, type ThemeName } from "./themes";

// CHANGE THIS ONE LINE TO SWITCH THE ENTIRE WEB DASHBOARD DESIGN:
// "green" (2) | "orangeArt" (6) | "skyBlue" (5) | "navyPeach" (1) | "orangeCream" (7)
export const DEFAULT_THEME: ThemeName = "green";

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
}