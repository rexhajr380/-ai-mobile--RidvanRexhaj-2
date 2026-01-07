import { Platform } from "react-native";

const primaryColor = "#10B981";
const primaryDark = "#059669";

export const Colors = {
  light: {
    text: "#111827",
    textSecondary: "#6B7280",
    buttonText: "#FFFFFF",
    tabIconDefault: "#6B7280",
    tabIconSelected: primaryColor,
    link: primaryColor,
    primary: primaryColor,
    primaryDark: primaryDark,
    danger: "#EF4444",
    warning: "#F59E0B",
    success: primaryColor,
    backgroundRoot: "#FFFFFF",
    backgroundDefault: "#F9FAFB",
    backgroundSecondary: "#F3F4F6",
    backgroundTertiary: "#E5E7EB",
    border: "#E5E7EB",
    inputBorder: "#D1D5DB",
    cardBackground: "#FFFFFF",
  },
  dark: {
    text: "#F9FAFB",
    textSecondary: "#9CA3AF",
    buttonText: "#FFFFFF",
    tabIconDefault: "#9CA3AF",
    tabIconSelected: primaryColor,
    link: primaryColor,
    primary: primaryColor,
    primaryDark: primaryDark,
    danger: "#EF4444",
    warning: "#F59E0B",
    success: primaryColor,
    backgroundRoot: "#121212",
    backgroundDefault: "#1E1E1E",
    backgroundSecondary: "#252525",
    backgroundTertiary: "#2D2D2D",
    border: "#374151",
    inputBorder: "#4B5563",
    cardBackground: "#1E1E1E",
  },
};

export const CategoryColors: Record<string, string> = {
  food: "#F59E0B",
  transport: "#3B82F6",
  entertainment: "#8B5CF6",
  shopping: "#EC4899",
  bills: "#EF4444",
  health: "#10B981",
  other: "#6B7280",
};

export const CategoryIcons: Record<string, string> = {
  food: "coffee",
  transport: "truck",
  entertainment: "film",
  shopping: "shopping-bag",
  bills: "credit-card",
  health: "heart",
  other: "more-horizontal",
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48,
  "5xl": 56,
  inputHeight: 48,
  buttonHeight: 48,
  fabSize: 56,
};

export const BorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  full: 9999,
};

const fontFamily = Platform.select({
  ios: "Inter",
  android: "Inter",
  web: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  default: "Inter",
});

export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: "700" as const,
    fontFamily,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 24,
    fontWeight: "600" as const,
    fontFamily,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 18,
    fontWeight: "600" as const,
    fontFamily,
  },
  h4: {
    fontSize: 16,
    fontWeight: "600" as const,
    fontFamily,
  },
  body: {
    fontSize: 16,
    fontWeight: "400" as const,
    fontFamily,
  },
  small: {
    fontSize: 14,
    fontWeight: "400" as const,
    fontFamily,
  },
  caption: {
    fontSize: 12,
    fontWeight: "400" as const,
    fontFamily,
    letterSpacing: 0.2,
  },
  link: {
    fontSize: 16,
    fontWeight: "500" as const,
    fontFamily,
  },
};

export const Fonts = {
  primary: fontFamily,
};
