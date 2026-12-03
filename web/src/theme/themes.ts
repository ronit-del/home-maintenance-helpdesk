export interface WebTheme {
    colors: {
        primary: string;
        dark: string;
        onPrimary: string;
        accent: string;
        background: string;
        card: string;
        text: string;
        muted: string;
        border: string;
        soft: string;
        softText: string;
        danger: string;
    };
    radius: {
        card: string;
        button: string;
        input: string;
    };
}

export const themes = {
    midnight: {
        colors: {
            primary: "#A8D95B",
            dark: "#1C2A1D",
            onPrimary: "#14200F",
            accent: "#D0F18C",
            background: "#0B100F",
            card: "#131A18",
            text: "#EDF3EF",
            muted: "#8B9891",
            border: "#29332F",
            soft: "#202B22",
            softText: "#C3E995",
            danger: "#F07171",
        },
        radius: { card: "16px", button: "10px", input: "10px" },
    },
    // Design 2: Green home services (Default)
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
        },
        radius: { card: "16px", button: "10px", input: "10px" },
    },
    // Design 6: Orange with 3D artwork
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
        },
        radius: { card: "20px", button: "999px", input: "12px" },
    },
    // Design 5: Light blue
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
        },
        radius: { card: "16px", button: "999px", input: "10px" },
    },
    // Design 1: Peach and navy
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
        },
        radius: { card: "14px", button: "12px", input: "10px" },
    },
    // Design 7: Orange on cream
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
        },
        radius: { card: "20px", button: "999px", input: "999px" },
    },
} satisfies Record<string, WebTheme>;

export type ThemeName = keyof typeof themes;