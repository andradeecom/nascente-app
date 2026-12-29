import { useState } from 'react';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as NativeSplash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useAnalytics, useHydrate, useOtaUpdate, useSync } from '@/hooks';
import { useOnboardingStore } from '@/stores/onboarding';
import { SplashScreen } from '@/components/organisms';
import { useThemeStore } from '@/stores/theme';
import { colors } from '@/theme/colors';

const FORCE_ONBOARDING = __DEV__ && false;

export function RootNavigator() {
  const isHydrated = useHydrate();
  useSync();
  useAnalytics();
  const hasCompletedOnboarding = useOnboardingStore((s) => s.hasCompleted);
  const themeName = useThemeStore((s) => s.theme);
  const [splashDone, setSplashDone] = useState(false);
  useOtaUpdate(splashDone);
  const shouldShowOnboarding = FORCE_ONBOARDING || !hasCompletedOnboarding;
  if (!isHydrated) {
    return null;
  }
  if (!splashDone) {
    return <SplashScreen onReady={() => NativeSplash.hideAsync()} onFinish={() => setSplashDone(true)} />;
  }
  const base = themeName === 'dark' ? DarkTheme : DefaultTheme;
  const { semantic } = colors[themeName];
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: semantic.accent,
      background: semantic.bgPrimary,
      card: semantic.bgPrimary,
      text: semantic.textPrimary,
      border: semantic.bgTertiary,
    },
  };
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={shouldShowOnboarding}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!shouldShowOnboarding} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="share-verse" options={{ presentation: 'fullScreenModal' }} />
        </Stack.Protected>
        <Stack.Screen name="(auth)" />
      </Stack>
    </ThemeProvider>
  );
}
