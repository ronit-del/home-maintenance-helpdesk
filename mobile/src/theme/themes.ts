export interface Theme {
    colors: {
        primary: string; // main buttons, active tab, banners
        dark: string; // dark panels, pressed states
        onPrimary: string; // text and icons placed on primary or dark
        accent: string; // decorative highlights
        background: string; // screen background
        card: string; // cards, inputs, tab bar
        text: string;
        muted: string; // secondary text
        border: string;
        soft: string; // light tint behind icons and secondary buttons
        softText: string; // text placed on soft
        danger: string;
        warningBg: string;
        warningText: string;
    };

    radius: {
        card: number;
        button: number;
        input: number;
        sheet: number;
    };
}

export const themes = {
    // Design 2: green home services
    green: {
        colors: {
            primary: "#047857",
            dark: "#065F46",
            onPrimary: "#FFFFFF",
            accent: "#34D399",
            background: "#F3F7F5",
            card: "#FFFFFF",
            text: "#17211D",
            muted: "#55645D",
            border: "#D5DED9",
            soft: "#D1FAE5",
            softText: "#065F46",
            danger: "#B91C1C",
            warningBg: "#FEF3C7",
            warningText: "#78350F",
        },
        radius: { card: 20, button: 14, input: 14, sheet: 32 },
    },
    // Design 6: orange with 3D artwork
    orangeArt: {
        colors: {
            primary: "#C2410C",
            dark: "#7C2D12",
            onPrimary: "#FFFFFF",
            accent: "#FDBA74",
            background: "#FFF7F2",
            card: "#FFFFFF",
            text: "#1C1917",
            muted: "#6B5B52",
            border: "#F1DDD1",
            soft: "#FFEDD5",
            softText: "#7C2D12",
            danger: "#B91C1C",
            warningBg: "#FEF3C7",
            warningText: "#78350F",
        },
        radius: { card: 24, button: 999, input: 16, sheet: 36 },
    },
    // Design 5: light blue
    skyBlue: {
        colors: {
            primary: "#0369A1",
            dark: "#0C4A6E",
            onPrimary: "#FFFFFF",
            accent: "#38BDF8",
            background: "#F0F9FF",
            card: "#FFFFFF",
            text: "#0F172A",
            muted: "#475569",
            border: "#D3E6F2",
            soft: "#E0F2FE",
            softText: "#0C4A6E",
            danger: "#B91C1C",
            warningBg: "#FEF3C7",
            warningText: "#78350F",
        },
        radius: { card: 20, button: 999, input: 14, sheet: 32 },
    },
    // Design 1: peach and navy
    navyPeach: {
        colors: {
            primary: "#1E3A8A",
            dark: "#172554",
            onPrimary: "#FFFFFF",
            accent: "#F4A77C",
            background: "#FFF6EF",
            card: "#FFFFFF",
            text: "#14213D",
            muted: "#5B6478",
            border: "#F0DED2",
            soft: "#FDE6D8",
            softText: "#7C2D12",
            danger: "#B91C1C",
            warningBg: "#FEF3C7",
            warningText: "#78350F",
        },
        radius: { card: 18, button: 16, input: 14, sheet: 32 },
    },
    // Design 7: orange on cream
    orangeCream: {
        colors: {
            primary: "#A94A07",
            dark: "#78350F",
            onPrimary: "#FFFFFF",
            accent: "#FB923C",
            background: "#FAF5EF",
            card: "#FFFFFF",
            text: "#2B1D12",
            muted: "#6B5A4B",
            border: "#E8DCCD",
            soft: "#FFEDD5",
            softText: "#78350F",
            danger: "#B91C1C",
            warningBg: "#FEF3C7",
            warningText: "#78350F",
        },
        radius: { card: 24, button: 999, input: 999, sheet: 36 },
    },
} satisfies Record<string, Theme>;

export type ThemeName = keyof typeof themes;
