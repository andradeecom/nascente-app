import { useNavigation, useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding';

export function useAuthExit() {
  const root = useNavigation('/');
  const router = useRouter();
  return () => {
    if (!useOnboardingStore.getState().hasCompleted) {
      router.dismissTo('/onboarding/preferences');
      return;
    }
    // Leave the entire auth stack, including any intermediate registration or recovery screens.
    if (root.getState()?.index) root.goBack();
    else router.replace('/(tabs)');
  };
}
