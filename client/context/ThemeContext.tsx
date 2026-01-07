import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useColorScheme as useSystemColorScheme, Appearance, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "@/constants/theme";

type ColorScheme = "light" | "dark";
type ThemePreference = "light" | "dark" | "system";

interface ThemeContextType {
  theme: typeof Colors.light;
  isDark: boolean;
  colorScheme: ColorScheme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "@budget_manager_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useSystemColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((stored) => {
      if (stored === "light" || stored === "dark" || stored === "system") {
        setPreferenceState(stored);
      }
      setIsLoaded(true);
    }).catch(() => {
      setIsLoaded(true);
    });
  }, []);

  const setPreference = useCallback((newPreference: ThemePreference) => {
    setPreferenceState(newPreference);
    AsyncStorage.setItem(THEME_STORAGE_KEY, newPreference).catch(() => {});
  }, []);

  const colorScheme: ColorScheme = 
    preference === "system" 
      ? (systemColorScheme || "light") 
      : preference;

  const isDark = colorScheme === "dark";
  const theme = Colors[colorScheme] || Colors.light;

  const toggleTheme = useCallback(() => {
    const newPreference: ThemePreference = isDark ? "light" : "dark";
    setPreferenceState(newPreference);
    AsyncStorage.setItem(THEME_STORAGE_KEY, newPreference).catch(() => {});
  }, [isDark]);

  if (!isLoaded) {
    const initialTheme = Colors[systemColorScheme || "light"] || Colors.light;
    return (
      <View style={{ flex: 1, backgroundColor: initialTheme.backgroundRoot }} />
    );
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        colorScheme,
        preference,
        setPreference,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useThemeContext must be used within a ThemeProvider");
  }
  return context;
}
