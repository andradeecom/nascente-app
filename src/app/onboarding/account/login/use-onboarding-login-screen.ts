import { useLoginScreen } from '@/hooks/use-login-screen';
import { capture } from '@/lib/posthog';

export default function useOnboardingLoginScreen() {
  return {
    ...useLoginScreen(true),
    handleRegisterPress: () => capture('onboarding_account_choice', { choice: 'register' }),
  };
}
