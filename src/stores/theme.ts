import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { UnistylesRuntime } from 'react-native-unistyles';

export const THEME_OPTIONS = ['light', 'dark'] as const;
export type ThemeName = (typeof THEME_OPTIONS)[number];

type ThemeState = {
  theme: ThemeName;
  hasHydrated: boolean;
  setTheme: (theme: ThemeName) => void;
  finishHydration: () => void;
};

// Native alerts, keyboards and controls follow the app theme, not the system one.
function applyTheme(theme: ThemeName) {
  UnistylesRuntime.setTheme(theme);
  Appearance.setColorScheme(theme);
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      hasHydrated: false,
      finishHydration: () => set({ hasHydrated: true }),
      setTheme: (theme: ThemeName) => {
        set({ theme });
        applyTheme(theme);
      },
    }),
    {
      name: 'nascente-theme',
      version: 1,
      partialize: ({ theme }) => ({ theme }),
      migrate: (state) => ({
        theme: (state as { theme?: string } | null)?.theme === 'dark' ? ('dark' as const) : ('light' as const),
      }),
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: (initial) => (state) => {
        applyTheme(state?.theme ?? initial.theme);
        initial.finishHydration();
      },
    }
  )
);
