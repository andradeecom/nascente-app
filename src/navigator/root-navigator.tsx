import { apiOrigin } from '@/lib/api-config';
import { useState } from 'react';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as NativeSplash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useAnalytics, useHydrate, useOtaUpdate, useSync } from '@/hooks';
import { useOnboardingStore } from '@/stores/onboarding';
import { SplashScreen } from '@/components/organisms';
import { useThemeStore } from '@/stores/theme';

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
  return (
    <ThemeProvider value={themeName === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={shouldShowOnboarding}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!shouldShowOnboarding} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="share-verse" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!shouldShowOnboarding || !!apiOrigin()}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
