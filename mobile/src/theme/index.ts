import { themes, type ThemeName } from "./themes";

// CHANGE THIS ONE LINE TO SWITCH THE WHOLE APP'S DESIGN:
//   "green" (Design 2) | "orangeArt" (6) | "skyBlue" (5) | "navyPeach" (1) | "orangeCream" (7)
export const DEFAULT_THEME: ThemeName = "green";

// Optional: set EXPO_PUBLIC_THEME=skyBlue in mobile/.env to override without editing code
const fromEnv = process.env.EXPO_PUBLIC_THEME;
export const themeName: ThemeName =
    fromEnv && Object.keys(themes).includes(fromEnv)
        ? (fromEnv as ThemeName)
        : DEFAULT_THEME;

export const theme = themes[themeName];
export const colors = theme.colors;
export const radius = theme.radius;

export { themes, type ThemeName };
