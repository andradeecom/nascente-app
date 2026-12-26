import { Redirect, Stack, usePathname } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding';

export default function AuthLayout() {
  const hasCompleted = useOnboardingStore((s) => s.hasCompleted);
  const pathname = usePathname();
  if (!hasCompleted && pathname !== '/reset-password' && pathname !== '/confirm-email') {
    return <Redirect href="/onboarding" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
