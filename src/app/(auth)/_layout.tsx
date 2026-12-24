import { Redirect, Stack, useSegments } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding';

export default function AuthLayout() {
  const hasCompleted = useOnboardingStore((s) => s.hasCompleted);
  const [, screen] = useSegments();
  if (!hasCompleted && screen !== 'reset-password' && screen !== 'confirm-email') {
    return <Redirect href="/onboarding" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
