import { useRouter } from 'expo-router';
import { useOnboardingStore } from '@/stores/onboarding';
import { capture } from '@/lib/posthog';

export default function useOnboardingWelcomeScreen() {
  const router = useRouter();
  const complete = useOnboardingStore((s) => s.complete);

  const handleStartReading = () => {
    capture('onboarding_completed', { entry: 'read' });
    complete();
    router.replace('/(tabs)');
  };

  return {
    handleStartReading,
  };
}
